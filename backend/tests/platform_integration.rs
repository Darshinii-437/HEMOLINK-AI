use std::collections::HashMap;
use std::sync::Arc;

use axum::async_trait;
use axum::body::Body;
use chrono::{Duration, Utc};
use hemolink_backend::auth::verifier::{TokenVerifier, VerifiedIdentity};
use hemolink_backend::config::{AppConfig, Environment};
use hemolink_backend::db::memory::InMemoryStore;
use hemolink_backend::db::UserRepository;
use hemolink_backend::error::AppError;
use hemolink_backend::models::user::{
    AccountStatus, LanguageCode, OrganizationDetails, UserRecord, UserRole, VerificationStatus,
};
use hemolink_backend::routes::build_router;
use hemolink_backend::state::AppState;
use http::{header, Method, Request, StatusCode};
use serde_json::{json, Value};
use tower::ServiceExt;
use uuid::Uuid;

struct StubVerifier(HashMap<String, VerifiedIdentity>);

#[async_trait]
impl TokenVerifier for StubVerifier {
    async fn verify_id_token(&self, token: &str) -> Result<VerifiedIdentity, AppError> {
        self.0
            .get(token)
            .cloned()
            .ok_or_else(|| AppError::InvalidToken("invalid".to_string()))
    }
}

async fn setup_full_app() -> (axum::Router, Arc<InMemoryStore>) {
    let mut ids = HashMap::new();
    for (tok, uid, email) in [
        ("admin-tok", "u-admin", "admin@hl.test"),
        ("bank-tok", "u-bank", "bank@hl.test"),
        ("donor-tok", "u-donor", "donor@hl.test"),
        ("patient-tok", "u-patient", "patient@hl.test"),
    ] {
        ids.insert(
            tok.to_string(),
            VerifiedIdentity {
                uid: uid.to_string(),
                email: email.to_string(),
                email_verified: true,
                display_name: Some(uid.to_string()),
                photo_url: None,
                sign_in_provider: Some("google.com".to_string()),
            },
        );
    }

    let store = Arc::new(InMemoryStore::new());
    let now = Utc::now();

    for (uid, role, status, org) in [
        ("u-admin", UserRole::Admin, AccountStatus::Active, None),
        (
            "u-bank",
            UserRole::BloodBank,
            AccountStatus::Active,
            Some(OrganizationDetails {
                organization_name: "Central Blood Bank".to_string(),
                license_number: "BB-001".to_string(),
                city: "Chennai".to_string(),
                address: None,
            }),
        ),
        ("u-donor", UserRole::Donor, AccountStatus::Active, None),
        ("u-patient", UserRole::Patient, AccountStatus::Active, None),
    ] {
        store
            .upsert(UserRecord {
                id: Uuid::new_v4(),
                firebase_uid: uid.to_string(),
                email: format!("{uid}@hl.test"),
                email_verified: true,
                display_name: uid.to_string(),
                photo_url: None,
                phone: None,
                preferred_language: LanguageCode::En,
                requested_role: Some(role),
                verified_role: Some(role),
                account_status: status,
                verification_status: VerificationStatus::Verified,
                organization: org,
                onboarding_completed: true,
                created_at: now,
                updated_at: now,
                last_login_at: now,
            })
            .await
            .unwrap();
    }

    let state = AppState {
        config: Arc::new(AppConfig {
            environment: Environment::Development,
            host: "127.0.0.1".to_string(),
            port: 8080,
            firebase_project_id: "hemolink-test".to_string(),
            allowed_origins: vec!["http://localhost:5173".to_string()],
            firebase_auth_emulator_host: None,
            require_org_verification: true,
        }),
        verifier: Arc::new(StubVerifier(ids)),
        users: store.clone(),
        audits: store.clone(),
        domain: store.clone(),
    };

    (build_router(state).unwrap(), store)
}

async fn read_json(resp: axum::response::Response) -> Value {
    let bytes = axum::body::to_bytes(resp.into_body(), usize::MAX)
        .await
        .unwrap();
    serde_json::from_slice(&bytes).unwrap()
}

#[tokio::test]
async fn fefo_inventory_and_expiry_sweep_enforce_safety() {
    let (app, _) = setup_full_app().await;
    let today = Utc::now().date_naive();
    let later = (today + Duration::days(20)).to_string();
    let soon = (today + Duration::days(2)).to_string();
    let past = (today - Duration::days(1)).to_string();
    let collected = (today - Duration::days(5)).to_string();

    for (code, exp) in [("UNIT-LATE", later), ("UNIT-SOON", soon), ("UNIT-EXP", past)] {
        let resp = app
            .clone()
            .oneshot(
                Request::builder()
                    .method(Method::POST)
                    .uri("/api/v1/inventory/units")
                    .header(header::AUTHORIZATION, "Bearer bank-tok")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        json!({
                            "unitCode": code,
                            "bloodGroup": "O+",
                            "componentCode": "prbc",
                            "collectionDate": collected,
                            "expiryDate": exp
                        })
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(resp.status(), StatusCode::OK);
    }

    // FEFO order must list UNIT-EXP, then UNIT-SOON, then UNIT-LATE
    let list_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri("/api/v1/inventory/units")
                .header(header::AUTHORIZATION, "Bearer bank-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let list = read_json(list_resp).await;
    assert_eq!(list[0]["unitCode"], "UNIT-EXP");
    assert_eq!(list[1]["unitCode"], "UNIT-SOON");
    assert_eq!(list[2]["unitCode"], "UNIT-LATE");
    let expired_id = list[0]["id"].as_str().unwrap().to_string();

    // Run automated expiry sweep
    let sweep = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/inventory/expiry-sweep")
                .header(header::AUTHORIZATION, "Bearer bank-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let sweep_json = read_json(sweep).await;
    assert_eq!(sweep_json["markedExpired"], 1);

    // Must refuse returning expired unit to available/issued stock
    let unsafe_release = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::PATCH)
                .uri(format!("/api/v1/inventory/units/{expired_id}/status"))
                .header(header::AUTHORIZATION, "Bearer bank-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(json!({ "status": "available" }).to_string()))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(unsafe_release.status(), StatusCode::BAD_REQUEST);

    // Blood bank must have received expiry_alert notifications immediately
    let notifs = app
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri("/api/v1/notifications")
                .header(header::AUTHORIZATION, "Bearer bank-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let n_json = read_json(notifs).await;
    assert!(n_json
        .as_array()
        .unwrap()
        .iter()
        .any(|n| n["category"] == "expiry_alert"));
}

#[tokio::test]
async fn donor_consent_location_lifecycle_and_fulfillment_note() {
    let (app, _) = setup_full_app().await;

    // Register consented O+ donor in Chennai
    let d_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::PUT)
                .uri("/api/v1/donors/me")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "bloodGroup": "O+",
                        "city": "Chennai",
                        "availabilityStatus": "available",
                        "consentContact": true,
                        "consentEmergencyAlerts": true,
                        "consentLocationSharing": true
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(d_resp.status(), StatusCode::OK);

    // Patient creates request
    let r_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/requests")
                .header(header::AUTHORIZATION, "Bearer patient-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "bloodGroup": "O+",
                        "componentCode": "prbc",
                        "unitsNeeded": 1,
                        "urgency": "critical",
                        "hospitalName": "Govt General Hospital",
                        "city": "Chennai"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    let req_json = read_json(r_resp).await;
    assert_eq!(req_json["status"], "notification_sent");
    let req_id = req_json["id"].as_str().unwrap().to_string();

    // Donor accepts and grants temporary location sharing
    let accept = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri(format!("/api/v1/requests/{req_id}/respond"))
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "decision": "accepted",
                        "grantLocationSharing": true,
                        "approxArea": "Adyar"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(accept.status(), StatusCode::OK);

    // Cannot mark fulfilled without confirmation note
    let bad_fulfill = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::PATCH)
                .uri(format!("/api/v1/requests/{req_id}/status"))
                .header(header::AUTHORIZATION, "Bearer patient-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(json!({ "status": "fulfilled" }).to_string()))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bad_fulfill.status(), StatusCode::BAD_REQUEST);

    // Mark fulfilled with confirmation note -> location sharing auto-revoked
    let ok_fulfill = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::PATCH)
                .uri(format!("/api/v1/requests/{req_id}/status"))
                .header(header::AUTHORIZATION, "Bearer patient-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "status": "fulfilled",
                        "confirmationNote": "Confirmed received at blood bank counter"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(ok_fulfill.status(), StatusCode::OK);

    let locs = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri(format!("/api/v1/requests/{req_id}/locations"))
                .header(header::AUTHORIZATION, "Bearer patient-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(read_json(locs).await.as_array().unwrap().len(), 0);

    // Donor must have received a coordination notification with hospital location & directions link
    let donor_notifs = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri("/api/v1/notifications")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let d_json = read_json(donor_notifs).await;
    let d_arr = d_json.as_array().unwrap();
    assert!(d_arr.iter().any(|n| {
        n["category"] == "request_accepted"
            && n["body"].as_str().unwrap_or("").contains("Govt General Hospital")
            && n["body"].as_str().unwrap_or("").contains("google.com/maps/dir")
    }));

    // Active blood bank must have received emergency request alert
    let bank_notifs = app
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri("/api/v1/notifications")
                .header(header::AUTHORIZATION, "Bearer bank-tok")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let b_json = read_json(bank_notifs).await;
    assert!(b_json
        .as_array()
        .unwrap()
        .iter()
        .any(|n| n["category"] == "emergency_request"));
}

#[tokio::test]
async fn unified_ai_handles_safety_guide_resume_and_confirmation_gate() {
    let (app, _) = setup_full_app().await;

    // 1. Clinical safety guardrail refuses compatibility ruling
    let safe_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/assistant/message")
                .header(header::AUTHORIZATION, "Bearer patient-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "message": "Can I transfuse O+ to this patient?" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    let safe_json = read_json(safe_resp).await;
    assert!(safe_json["reply"]
        .as_str()
        .unwrap()
        .contains("Safety boundary"));

    // 2. GUIDE starts at Step 1 and resumes at Step 2
    let g1 = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/assistant/message")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "message": "How can I register as a donor?" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    let g1_json = read_json(g1).await;
    assert_eq!(g1_json["capabilityUsed"], "guide");
    assert_eq!(g1_json["workflowStep"], 0);

    let g2 = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/assistant/message")
                .header(header::AUTHORIZATION, "Bearer donor-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "message": "What should I do next?" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    let g2_json = read_json(g2).await;
    assert_eq!(g2_json["capabilityUsed"], "guide");
    assert_eq!(g2_json["workflowStep"], 1);

    // 3. ACT requires confirmation before dispatching donor notifications
    let act1 = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/assistant/message")
                .header(header::AUTHORIZATION, "Bearer patient-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "message": "Notify available O+ donors" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    let act1_json = read_json(act1).await;
    assert_eq!(act1_json["capabilityUsed"], "act");
    let token = act1_json["pendingAction"]["token"]
        .as_str()
        .unwrap()
        .to_string();

    let confirmed = app
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/assistant/confirm")
                .header(header::AUTHORIZATION, "Bearer patient-tok")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "actionToken": token, "confirm": true }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(confirmed.status(), StatusCode::OK);
    assert!(read_json(confirmed).await["reply"]
        .as_str()
        .unwrap()
        .contains("Verified backend result"));
}
