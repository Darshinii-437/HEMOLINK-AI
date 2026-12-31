use std::env;
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU8, Ordering};
use std::sync::Arc;
use std::time::Duration;

use chrono::Utc;
use jsonwebtoken::{encode, Algorithm, EncodingKey, Header};
use reqwest::Client;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tokio::sync::{Mutex, RwLock};
use tracing::{info, warn};

const MODE_MEMORY: u8 = 0;
const MODE_FILE: u8 = 1;
const MODE_FIRESTORE: u8 = 2;

static ACTIVE_STORAGE_MODE: AtomicU8 = AtomicU8::new(MODE_MEMORY);

/// Returns active backend storage mode (never exposes credentials or connection strings).
pub fn active_storage_mode() -> &'static str {
    match ACTIVE_STORAGE_MODE.load(Ordering::Relaxed) {
        MODE_FIRESTORE => "firestore",
        MODE_FILE => "file",
        _ => "memory",
    }
}

#[derive(Deserialize)]
struct ServiceAccount {
    project_id: String,
    client_email: String,
    private_key: String,
}

#[derive(Serialize)]
struct TokenClaims<'a> {
    iss: &'a str,
    scope: &'a str,
    aud: &'a str,
    exp: i64,
    iat: i64,
}

#[derive(Deserialize)]
struct OAuthTokenResponse {
    access_token: String,
    expires_in: Option<i64>,
}

pub struct FirestoreClient {
    project_id: String,
    client_email: String,
    private_key: String,
    http: Client,
    cached_token: Arc<RwLock<Option<(String, i64)>>>,
}

impl FirestoreClient {
    fn from_service_account_json(raw: &str) -> Result<Self, String> {
        let sa: ServiceAccount = serde_json::from_str(raw)
            .map_err(|_| "FIREBASE_SERVICE_ACCOUNT_JSON is not valid service-account JSON".to_string())?;
        if sa.project_id.trim().is_empty()
            || sa.client_email.trim().is_empty()
            || !sa.private_key.contains("PRIVATE KEY")
        {
            return Err("FIREBASE_SERVICE_ACCOUNT_JSON is missing required fields".to_string());
        }
        let http = Client::builder()
            .timeout(Duration::from_secs(15))
            .build()
            .map_err(|_| "Failed to initialize HTTP client for Firestore".to_string())?;
        let normalized_key = sa.private_key.replace("\\n", "\n");

        Ok(Self {
            project_id: sa.project_id.trim().to_string(),
            client_email: sa.client_email.trim().to_string(),
            private_key: normalized_key,
            http,
            cached_token: Arc::new(RwLock::new(None)),
        })
    }

    async fn get_access_token(&self) -> Option<String> {
        let now = Utc::now().timestamp();
        {
            let guard = self.cached_token.read().await;
            if let Some((ref tok, exp)) = *guard {
                if now < exp - 120 {
                    return Some(tok.clone());
                }
            }
        }

        let claims = TokenClaims {
            iss: &self.client_email,
            scope: "https://www.googleapis.com/auth/datastore",
            aud: "https://oauth2.googleapis.com/token",
            iat: now,
            exp: now + 3600,
        };

        let key = match EncodingKey::from_rsa_pem(self.private_key.as_bytes()) {
            Ok(k) => k,
            Err(_) => {
                warn!("Firestore persistence: failed to parse service account RSA key");
                return None;
            }
        };

        let assertion = match encode(&Header::new(Algorithm::RS256), &claims, &key) {
            Ok(jwt) => jwt,
            Err(_) => {
                warn!("Firestore persistence: failed to sign OAuth2 JWT");
                return None;
            }
        };

        let body = format!(
            "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion={assertion}"
        );

        let resp = match self
            .http
            .post("https://oauth2.googleapis.com/token")
            .header("Content-Type", "application/x-www-form-urlencoded")
            .body(body)
            .send()
            .await
        {
            Ok(r) => r,
            Err(err) => {
                warn!(error = %err, "Firestore persistence: OAuth2 token network error");
                return None;
            }
        };

        if !resp.status().is_success() {
            warn!(status = %resp.status(), "Firestore persistence: OAuth2 token request rejected");
            return None;
        }

        let parsed: OAuthTokenResponse = match resp.json().await {
            Ok(p) => p,
            Err(_) => {
                warn!("Firestore persistence: failed to parse OAuth2 token response");
                return None;
            }
        };

        let ttl = parsed.expires_in.unwrap_or(3600).max(300);
        let mut guard = self.cached_token.write().await;
        *guard = Some((parsed.access_token.clone(), now + ttl));
        Some(parsed.access_token)
    }

    fn doc_url(&self, bucket: &str) -> String {
        format!(
            "https://firestore.googleapis.com/v1/projects/{}/databases/(default)/documents/hemolink_state/{}",
            self.project_id, bucket
        )
    }

    pub async fn load_bucket(&self, bucket: &str) -> Option<String> {
        let token = self.get_access_token().await?;
        let resp = match self
            .http
            .get(self.doc_url(bucket))
            .bearer_auth(&token)
            .send()
            .await
        {
            Ok(r) => r,
            Err(err) => {
                warn!(bucket, error = %err, "Firestore load error");
                return None;
            }
        };

        if resp.status().as_u16() == 404 {
            return None;
        }
        if !resp.status().is_success() {
            warn!(bucket, status = %resp.status(), "Firestore load returned non-success status");
            return None;
        }

        let val: serde_json::Value = resp.json().await.ok()?;
        val.get("fields")
            .and_then(|f| f.get("json"))
            .and_then(|j| j.get("stringValue"))
            .and_then(|s| s.as_str())
            .map(|s| s.to_string())
    }

    pub async fn save_bucket(&self, bucket: &str, payload: &str) {
        let Some(token) = self.get_access_token().await else {
            return;
        };
        let body = json!({
            "fields": {
                "json": { "stringValue": payload },
                "updatedAt": { "stringValue": Utc::now().to_rfc3339() }
            }
        });
        match self
            .http
            .patch(self.doc_url(bucket))
            .bearer_auth(&token)
            .json(&body)
            .send()
            .await
        {
            Ok(r) if r.status().is_success() => {}
            Ok(r) => {
                warn!(bucket, status = %r.status(), "Firestore save returned non-success status");
            }
            Err(err) => {
                warn!(bucket, error = %err, "Firestore save network error");
            }
        }
    }
}

pub enum PersistBackend {
    Firestore(FirestoreClient),
    File { path: PathBuf, lock: Arc<Mutex<()>> },
}

impl PersistBackend {
    /// Initializes optional permanent storage from environment:
    /// 1. `FIREBASE_SERVICE_ACCOUNT_JSON` (or `GOOGLE_APPLICATION_CREDENTIALS` file path) -> Firebase Firestore REST API (free Spark tier, survives Render sleeps/redeploys).
    /// 2. `DATA_FILE_PATH` -> atomic local JSON snapshot file (for local dev or mounted persistent disk).
    /// 3. Neither set -> `None` (in-memory only).
    pub fn from_env() -> Option<Arc<Self>> {
        if let Ok(raw) = env::var("FIREBASE_SERVICE_ACCOUNT_JSON") {
            let trimmed = raw.trim();
            if !trimmed.is_empty() {
                match FirestoreClient::from_service_account_json(trimmed) {
                    Ok(client) => {
                        ACTIVE_STORAGE_MODE.store(MODE_FIRESTORE, Ordering::Relaxed);
                        info!(project = %client.project_id, "Permanent storage enabled: Firebase Firestore");
                        return Some(Arc::new(Self::Firestore(client)));
                    }
                    Err(msg) => {
                        warn!(reason = %msg, "Firestore disabled; falling back to in-memory/file storage");
                    }
                }
            }
        }

        if let Ok(creds_path) = env::var("GOOGLE_APPLICATION_CREDENTIALS") {
            let p = creds_path.trim();
            if !p.is_empty() {
                match fs::read_to_string(p)
                    .map_err(|_| "Could not read GOOGLE_APPLICATION_CREDENTIALS file".to_string())
                    .and_then(|raw| FirestoreClient::from_service_account_json(&raw))
                {
                    Ok(client) => {
                        ACTIVE_STORAGE_MODE.store(MODE_FIRESTORE, Ordering::Relaxed);
                        info!(project = %client.project_id, "Permanent storage enabled: Firebase Firestore (file creds)");
                        return Some(Arc::new(Self::Firestore(client)));
                    }
                    Err(msg) => {
                        warn!(reason = %msg, "Firestore file credentials invalid; falling back");
                    }
                }
            }
        }

        if let Ok(file_path) = env::var("DATA_FILE_PATH") {
            let trimmed = file_path.trim();
            if !trimmed.is_empty() {
                ACTIVE_STORAGE_MODE.store(MODE_FILE, Ordering::Relaxed);
                info!(path = %trimmed, "Permanent storage enabled: local JSON snapshot file");
                return Some(Arc::new(Self::File {
                    path: PathBuf::from(trimmed),
                    lock: Arc::new(Mutex::new(())),
                }));
            }
        }

        ACTIVE_STORAGE_MODE.store(MODE_MEMORY, Ordering::Relaxed);
        info!("Storage mode: in-memory (configure FIREBASE_SERVICE_ACCOUNT_JSON or DATA_FILE_PATH for persistence)");
        None
    }

    pub fn is_firestore(&self) -> bool {
        matches!(self, Self::Firestore(_))
    }

    pub async fn load_firestore_bucket(&self, bucket: &str) -> Option<String> {
        match self {
            Self::Firestore(client) => client.load_bucket(bucket).await,
            Self::File { .. } => None,
        }
    }

    pub async fn save_firestore_bucket(&self, bucket: &str, payload: &str) {
        if let Self::Firestore(client) = self {
            client.save_bucket(bucket, payload).await;
        }
    }

    pub fn load_file_snapshot(&self) -> Option<String> {
        match self {
            Self::File { path, .. } => fs::read_to_string(path).ok(),
            Self::Firestore(_) => None,
        }
    }

    pub async fn save_file_snapshot(&self, json_payload: String) {
        let Self::File { path, lock } = self else {
            return;
        };
        let _guard = lock.lock().await;
        let path_clone = path.clone();
        let res = tokio::task::spawn_blocking(move || -> std::io::Result<()> {
            if let Some(parent) = path_clone.parent() {
                if !parent.as_os_str().is_empty() {
                    fs::create_dir_all(parent)?;
                }
            }
            let tmp = path_clone.with_extension("json.tmp");
            fs::write(&tmp, json_payload.as_bytes())?;
            fs::rename(&tmp, &path_clone)?;
            Ok(())
        })
        .await;

        if let Ok(Err(err)) = res {
            warn!(error = %err, "Failed writing local snapshot file");
        }
    }
}
