use std::collections::HashMap;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use axum::async_trait;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine as _;
use jsonwebtoken::jwk::JwkSet;
use jsonwebtoken::{decode, decode_header, Algorithm, DecodingKey, Validation};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;
use tracing::debug;

use crate::error::AppError;

const GOOGLE_JWKS_URL: &str =
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const DEFAULT_JWKS_TTL_SECS: u64 = 3600;
const MIN_REFRESH_COOLDOWN_SECS: u64 = 30;
const MAX_FIREBASE_UID_LEN: usize = 128;
const CLOCK_SKEW_LEEWAY_SECS: u64 = 60;

#[derive(Debug, Clone)]
pub struct VerifiedIdentity {
    pub uid: String,
    pub email: String,
    pub email_verified: bool,
    pub display_name: Option<String>,
    pub photo_url: Option<String>,
    pub sign_in_provider: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FirebaseClaimSet {
    pub sub: String,
    pub aud: String,
    pub iss: String,
    pub exp: u64,
    pub iat: u64,
    pub auth_time: Option<u64>,
    pub email: Option<String>,
    pub email_verified: Option<bool>,
    pub name: Option<String>,
    pub picture: Option<String>,
    pub firebase: Option<FirebaseMeta>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FirebaseMeta {
    pub sign_in_provider: Option<String>,
}

#[async_trait]
pub trait TokenVerifier: Send + Sync {
    async fn verify_id_token(&self, token: &str) -> Result<VerifiedIdentity, AppError>;
}

struct CachedJwks {
    keys: HashMap<String, DecodingKey>,
    expires_at: Instant,
    last_fetch: Instant,
}

pub struct FirebaseTokenVerifier {
    project_id: String,
    expected_issuer: String,
    emulator_host: Option<String>,
    http_client: reqwest::Client,
    cache: RwLock<Option<CachedJwks>>,
}

impl FirebaseTokenVerifier {
    pub fn new(project_id: String, emulator_host: Option<String>) -> Self {
        let expected_issuer = format!("https://securetoken.google.com/{project_id}");
        let http_client = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .build()
            .expect("failed to initialize reqwest HTTP client");

        Self {
            project_id,
            expected_issuer,
            emulator_host,
            http_client,
            cache: RwLock::new(None),
        }
    }

    async fn get_decoding_key(&self, kid: &str) -> Result<DecodingKey, AppError> {
        {
            let guard = self.cache.read().await;
            if let Some(cached) = guard.as_ref() {
                if Instant::now() < cached.expires_at {
                    if let Some(key) = cached.keys.get(kid) {
                        return Ok(key.clone());
                    }
                }
            }
        }

        self.refresh_jwks_if_allowed().await?;

        let guard = self.cache.read().await;
        guard
            .as_ref()
            .and_then(|c| c.keys.get(kid).cloned())
            .ok_or_else(|| AppError::InvalidToken(format!("unknown signing key id '{kid}'")))
    }

    async fn refresh_jwks_if_allowed(&self) -> Result<(), AppError> {
        {
            let guard = self.cache.read().await;
            if let Some(cached) = guard.as_ref() {
                // Prevent amplification attacks using bogus `kid` headers.
                if cached.last_fetch.elapsed() < Duration::from_secs(MIN_REFRESH_COOLDOWN_SECS)
                    && Instant::now() < cached.expires_at
                {
                    return Ok(());
                }
            }
        }

        debug!("Fetching Google SecureToken JWKS");
        let resp = self
            .http_client
            .get(GOOGLE_JWKS_URL)
            .send()
            .await
            .map_err(|_| AppError::JwksUnavailable)?;

        if !resp.status().is_success() {
            return Err(AppError::JwksUnavailable);
        }

        let max_age_secs = resp
            .headers()
            .get(http::header::CACHE_CONTROL)
            .and_then(|v| v.to_str().ok())
            .and_then(parse_cache_control_max_age)
            .unwrap_or(DEFAULT_JWKS_TTL_SECS)
            .clamp(60, 86_400);

        let jwk_set: JwkSet = resp.json().await.map_err(|_| AppError::JwksUnavailable)?;

        let mut keys = HashMap::new();
        for jwk in &jwk_set.keys {
            if let Some(kid) = &jwk.common.key_id {
                if let Ok(decoding_key) = DecodingKey::from_jwk(jwk) {
                    keys.insert(kid.clone(), decoding_key);
                }
            }
        }

        if keys.is_empty() {
            return Err(AppError::JwksUnavailable);
        }

        let now = Instant::now();
        let mut guard = self.cache.write().await;
        *guard = Some(CachedJwks {
            keys,
            expires_at: now + Duration::from_secs(max_age_secs),
            last_fetch: now,
        });

        Ok(())
    }

    fn verify_emulator_token(&self, token: &str) -> Result<VerifiedIdentity, AppError> {
        let mut parts = token.split('.');
        let header_b64 = parts
            .next()
            .ok_or_else(|| AppError::InvalidToken("malformed JWT header".to_string()))?;
        let payload_b64 = parts
            .next()
            .ok_or_else(|| AppError::InvalidToken("malformed JWT payload".to_string()))?;
        let _sig = parts
            .next()
            .ok_or_else(|| AppError::InvalidToken("malformed JWT signature segment".to_string()))?;
        if parts.next().is_some() {
            return Err(AppError::InvalidToken("unexpected extra JWT segment".to_string()));
        }

        let header_bytes = URL_SAFE_NO_PAD
            .decode(header_b64)
            .map_err(|_| AppError::InvalidToken("invalid base64 JWT header".to_string()))?;
        let header_json: serde_json::Value = serde_json::from_slice(&header_bytes)
            .map_err(|_| AppError::InvalidToken("invalid JSON JWT header".to_string()))?;

        // Firebase Auth Emulator issues unsigned JWTs with `alg: "none"`.
        if header_json.get("alg").and_then(|v| v.as_str()) != Some("none") {
            return Err(AppError::InvalidToken(
                "unexpected algorithm for Firebase Auth Emulator token".to_string(),
            ));
        }

        let payload_bytes = URL_SAFE_NO_PAD
            .decode(payload_b64)
            .map_err(|_| AppError::InvalidToken("invalid base64 JWT payload".to_string()))?;
        let claims: FirebaseClaimSet = serde_json::from_slice(&payload_bytes)
            .map_err(|_| AppError::InvalidToken("invalid Firebase JWT claims".to_string()))?;

        let now_epoch = current_unix_seconds();
        validate_claims(&claims, &self.project_id, &self.expected_issuer, now_epoch)?;
        Ok(claims_to_identity(claims))
    }
}

#[async_trait]
impl TokenVerifier for FirebaseTokenVerifier {
    async fn verify_id_token(&self, token: &str) -> Result<VerifiedIdentity, AppError> {
        let token = token.trim();
        if token.is_empty() {
            return Err(AppError::MissingToken);
        }

        if self.emulator_host.is_some() {
            return self.verify_emulator_token(token);
        }

        let header = decode_header(token)
            .map_err(|_| AppError::InvalidToken("malformed JWT header".to_string()))?;

        if header.alg != Algorithm::RS256 {
            return Err(AppError::InvalidToken(format!(
                "unsupported signing algorithm {:?}",
                header.alg
            )));
        }

        let kid = header
            .kid
            .ok_or_else(|| AppError::InvalidToken("missing JWT `kid` header".to_string()))?;

        let decoding_key = self.get_decoding_key(&kid).await?;

        let mut validation = Validation::new(Algorithm::RS256);
        validation.set_audience(&[self.project_id.as_str()]);
        validation.set_issuer(&[self.expected_issuer.as_str()]);
        validation.set_required_spec_claims(&["exp", "sub", "aud", "iss"]);
        validation.leeway = CLOCK_SKEW_LEEWAY_SECS;

        let token_data = decode::<FirebaseClaimSet>(token, &decoding_key, &validation)
            .map_err(|e| AppError::InvalidToken(format!("JWT verification failed: {e}")))?;

        let now_epoch = current_unix_seconds();
        validate_claims(
            &token_data.claims,
            &self.project_id,
            &self.expected_issuer,
            now_epoch,
        )?;

        Ok(claims_to_identity(token_data.claims))
    }
}

/// Validates Firebase ID token claims against Google's official requirements.
pub fn validate_claims(
    claims: &FirebaseClaimSet,
    expected_project_id: &str,
    expected_issuer: &str,
    now_epoch: u64,
) -> Result<(), AppError> {
    let sub = claims.sub.trim();
    if sub.is_empty() || sub.len() > MAX_FIREBASE_UID_LEN {
        return Err(AppError::InvalidToken("invalid `sub` claim".to_string()));
    }
    if claims.aud != expected_project_id {
        return Err(AppError::InvalidToken("mismatched `aud` claim".to_string()));
    }
    if claims.iss != expected_issuer {
        return Err(AppError::InvalidToken("mismatched `iss` claim".to_string()));
    }
    if claims.exp.saturating_add(CLOCK_SKEW_LEEWAY_SECS) <= now_epoch {
        return Err(AppError::InvalidToken("token expired".to_string()));
    }
    if claims.iat > now_epoch.saturating_add(CLOCK_SKEW_LEEWAY_SECS) {
        return Err(AppError::InvalidToken("`iat` claim is in the future".to_string()));
    }
    if let Some(auth_time) = claims.auth_time {
        if auth_time > now_epoch.saturating_add(CLOCK_SKEW_LEEWAY_SECS) {
            return Err(AppError::InvalidToken(
                "`auth_time` claim is in the future".to_string(),
            ));
        }
    }
    Ok(())
}

fn claims_to_identity(claims: FirebaseClaimSet) -> VerifiedIdentity {
    VerifiedIdentity {
        uid: claims.sub,
        email: claims.email.unwrap_or_default(),
        email_verified: claims.email_verified.unwrap_or(false),
        display_name: claims.name,
        photo_url: claims.picture,
        sign_in_provider: claims.firebase.and_then(|f| f.sign_in_provider),
    }
}

pub fn parse_cache_control_max_age(header_value: &str) -> Option<u64> {
    header_value.split(',').find_map(|part| {
        let trimmed = part.trim();
        trimmed
            .strip_prefix("max-age=")
            .and_then(|v| v.trim().parse::<u64>().ok())
    })
}

fn current_unix_seconds() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
