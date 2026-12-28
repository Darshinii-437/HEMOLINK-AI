use std::collections::HashMap;
use std::sync::Arc;

use axum::async_trait;
use axum::body::Body;
use chrono::Utc;
use hemolink_backend::auth::verifier::{
    parse_cache_control_max_age, validate_claims, FirebaseClaimSet, TokenVerifier, VerifiedIdentity,
};
use hemolink_backend::config::{parse_allowed_origins, AppConfig, Environment};
use hemolink_backend::db::memory::InMemoryStore;
use hemolink_backend::db::UserRepository;
use hemolink_backend::error::AppError;
use hemolink_backend::models::user::{
    AccountStatus, LanguageCode, UserRecord, UserRole, VerificationStatus,
};
use hemolink_backend::routes::build_router;
use hemolink_backend::state::AppState;
use http::{header, Method, Request, StatusCode};
use serde_json::{json, Value};
use tower::ServiceExt;
use uuid::Uuid;

struct StubTokenVerifier {
    identities: HashMap<String, VerifiedIdentity>,
}

#[async_trait]
impl TokenVerifier for StubTokenVerifier {
    async fn verify_id_token(&self, token: &str) -> Result<VerifiedIdentity, AppError> {
        self.identities
            .get(token)
            .cloned()
            .ok_or_else(|| AppError::InvalidToken("unknown stub token".to_string()))
    }
}

fn test_state() -> (AppState, Arc<InMemoryStore>) {
    let mut identities = HashMap::new();
    identities.insert(
        "donor-tok".to_string(),
        VerifiedIdentity {
            uid: "uid-donor-1".to_string(),
            email: "donor@example.org".to_string(),
            email_verified: true,
            display_name: Some("Asha Donor".to_string()),
            photo_url: None,
            sign_in_provider: Some("google.com".to_string()),
        },
    );
    identities.insert(
        "hospital-tok".to_string(),
        VerifiedIdentity {
            uid: "uid-hospital-1".to_string(),
            email: "ops@cityhospital.example".to_string(),
            email_verified: true,
            display_name: Some("City Hospital Ops".to_string()),
            photo_url: None,
            sign_in_provider: Some("google.com".to_string()),
        },
    );
    identities.insert(
        "admin-tok".to_string(),
        VerifiedIdentity {
            uid: "uid-admin-1".to_string(),
            email: "admin@hemolink.example".to_string(),
            email_verified: true,
            display_name: Some("Platform Admin".to_string()),
            photo_url: None,
            sign_in_provider: Some("google.com".to_string()),
        },
    );

    let store = Arc::new(InMemoryStore::new());
    let config = Arc::new(AppConfig {
        environment: Environment::Development,
        host: "127.0.0.1".to_string(),
        port: 8080,
        firebase_project_id: "hemolink-test".to_string(),
        allowed_origins: vec!["http://localhost:5173".to_string()],
        firebase_auth_emulator_host: None,
        require_org_verification: true,
    });

    let state = AppState {
        config,
        verifier: Arc::new(StubTokenVerifier { identities }),
        users: store.clone(),
        audits: store.clone(),
        domain: store.clone(),
    };
    (state, store)
}

#[tokio::test]
async fn unauthenticated_session_returns_401() {
    let (state, _) = test_state();
    let app = build_router(state).unwrap();

    let resp = app
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/auth/session")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();

    assert_eq!(resp.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn donor_onboarding_activates_donor_and_blocks_re_onboarding() {
    let (state, _) = test_state();
    let app = build_router(state).unwrap();

    // 1. Bootstrap session
    let resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/auth/session")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(resp.status(), StatusCode::OK);
    let body: Value =
        serde_json::from_slice(&axum::body::to_bytes(resp.into_body(), usize::MAX).await.unwrap())
            .unwrap();
    assert_eq!(body["nextStep"], "onboarding");
    assert_eq!(body["user"]["accountStatus"], "onboarding_required");

    // 2. Reject admin escalation
    let bad_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/auth/onboarding")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "displayName": "Asha Donor", "role": "admin" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bad_resp.status(), StatusCode::FORBIDDEN);

    // 3. Complete valid donor onboarding
    let ok_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/auth/onboarding")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "displayName": "Asha Donor",
                        "phone": "+91 98765 43210",
                        "preferredLanguage": "ta",
                        "role": "donor"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(ok_resp.status(), StatusCode::OK);
    let ok_body: Value = serde_json::from_slice(
        &axum::body::to_bytes(ok_resp.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(ok_body["nextStep"], "dashboard");
    assert_eq!(ok_body["user"]["verifiedRole"], "donor");
    assert_eq!(ok_body["user"]["accountStatus"], "active");

    // 4. Reject re-onboarding overwrite
    let dup_resp = app
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/auth/onboarding")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "displayName": "Asha Donor", "role": "patient" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(dup_resp.status(), StatusCode::CONFLICT);
}

#[tokio::test]
async fn hospital_onboarding_requires_separate_verification() {
    let (state, _) = test_state();
    let app = build_router(state).unwrap();

    let _ = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/auth/session")
                .header(header::AUTHORIZATION, "Bearer hospital-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();

    let resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/auth/onboarding")
                .header(header::AUTHORIZATION, "Bearer hospital-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "displayName": "City Hospital",
                        "role": "hospital",
                        "organizationName": "City Hospital Trust",
                        "licenseNumber": "TN-HOSP-2026-019",
                        "city": "Chennai"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();

    assert_eq!(resp.status(), StatusCode::OK);
    let body: Value =
        serde_json::from_slice(&axum::body::to_bytes(resp.into_body(), usize::MAX).await.unwrap())
            .unwrap();
    assert_eq!(body["nextStep"], "verification_pending");
    assert_eq!(body["user"]["requestedRole"], "hospital");
    assert!(body["user"]["verifiedRole"].is_null());
    assert_eq!(body["user"]["accountStatus"], "pending_verification");
    assert_eq!(body["user"]["verificationStatus"], "pending");

    // Must be denied from admin endpoints
    let admin_resp = app
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri("/api/v1/admin/users")
                .header(header::AUTHORIZATION, "Bearer hospital-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(admin_resp.status(), StatusCode::FORBIDDEN);
}

#[tokio::test]
async fn verified_admin_can_list_users_while_suspended_user_is_blocked() {
    let (state, store) = test_state();
    let now = Utc::now();

    store
        .upsert(UserRecord {
            id: Uuid::new_v4(),
            firebase_uid: "uid-admin-1".to_string(),
            email: "admin@hemolink.example".to_string(),
            email_verified: true,
            display_name: "Platform Admin".to_string(),
            photo_url: None,
            phone: None,
            preferred_language: LanguageCode::En,
            requested_role: Some(UserRole::Admin),
            verified_role: Some(UserRole::Admin),
            account_status: AccountStatus::Active,
            verification_status: VerificationStatus::Verified,
            organization: None,
            onboarding_completed: true,
            created_at: now,
            updated_at: now,
            last_login_at: now,
        })
        .await
        .unwrap();

    store
        .upsert(UserRecord {
            id: Uuid::new_v4(),
            firebase_uid: "uid-donor-1".to_string(),
            email: "donor@example.org".to_string(),
            email_verified: true,
            display_name: "Suspended User".to_string(),
            photo_url: None,
            phone: None,
            preferred_language: LanguageCode::En,
            requested_role: Some(UserRole::Donor),
            verified_role: Some(UserRole::Donor),
            account_status: AccountStatus::Suspended,
            verification_status: VerificationStatus::NotRequired,
            organization: None,
            onboarding_completed: true,
            created_at: now,
            updated_at: now,
            last_login_at: now,
        })
        .await
        .unwrap();

    let app = build_router(state).unwrap();

    let admin_ok = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri("/api/v1/admin/users")
                .header(header::AUTHORIZATION, "Bearer admin-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(admin_ok.status(), StatusCode::OK);

    let suspended = app
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri("/api/v1/users/me")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(suspended.status(), StatusCode::FORBIDDEN);
}

#[test]
fn claim_validation_and_security_guards_work() {
    let now = 1_800_000_000u64;
    let iss = "https://securetoken.google.com/hemolink-test";
    let valid = FirebaseClaimSet {
        sub: "abc123".to_string(),
        aud: "hemolink-test".to_string(),
        iss: iss.to_string(),
        exp: now + 3600,
        iat: now - 10,
        auth_time: Some(now - 10),
        email: Some("a@b.com".to_string()),
        email_verified: Some(true),
        name: None,
        picture: None,
        firebase: None,
    };
    assert!(validate_claims(&valid, "hemolink-test", iss, now).is_ok());

    let mut expired = valid.clone();
    expired.exp = now - 120;
    assert!(validate_claims(&expired, "hemolink-test", iss, now).is_err());

    let mut bad_aud = valid.clone();
    bad_aud.aud = "other-project".to_string();
    assert!(validate_claims(&bad_aud, "hemolink-test", iss, now).is_err());

    let mut empty_sub = valid.clone();
    empty_sub.sub = "   ".to_string();
    assert!(validate_claims(&empty_sub, "hemolink-test", iss, now).is_err());

    assert!(AppConfig::validate_security_policy(
        &Environment::Production,
        Some("127.0.0.1:9099"),
        true
    )
    .is_err());
    assert!(AppConfig::validate_security_policy(&Environment::Production, None, false).is_err());
    assert!(AppConfig::validate_security_policy(
        &Environment::Development,
        Some("127.0.0.1:9099"),
        false
    )
    .is_ok());

    assert!(parse_allowed_origins("*").is_err());
    assert_eq!(
        parse_allowed_origins("http://localhost:5173/, https://app.hemolink.in").unwrap(),
        vec!["http://localhost:5173", "https://app.hemolink.in"]
    );
    assert_eq!(
        parse_cache_control_max_age("public, max-age=19204, must-revalidate"),
        Some(19204)
    );
}
