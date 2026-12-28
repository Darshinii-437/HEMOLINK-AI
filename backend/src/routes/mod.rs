pub mod admin;
pub mod agent;
pub mod auth;
pub mod donor;
pub mod facilities;
pub mod health;
pub mod inventory;
pub mod notifications;
pub mod requests;
pub mod users;

use axum::routing::{delete, get, patch, post};
use axum::Router;
use http::header::{ACCEPT, AUTHORIZATION, CONTENT_TYPE};
use http::{HeaderValue, Method};
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::{DefaultMakeSpan, DefaultOnResponse, TraceLayer};
use tracing::Level;

use crate::state::AppState;

pub fn build_router(state: AppState) -> Result<Router, String> {
    let mut allowed_origins = Vec::with_capacity(state.config.allowed_origins.len());
    for origin in &state.config.allowed_origins {
        let hv = HeaderValue::from_str(origin)
            .map_err(|e| format!("invalid CORS origin '{origin}': {e}"))?;
        allowed_origins.push(hv);
    }

    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list(allowed_origins))
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PATCH,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([AUTHORIZATION, CONTENT_TYPE, ACCEPT])
        .allow_credentials(true);

    let trace = TraceLayer::new_for_http()
        .make_span_with(
            DefaultMakeSpan::new()
                .level(Level::INFO)
                .include_headers(false),
        )
        .on_response(DefaultOnResponse::new().level(Level::INFO));

    let api_v1 = Router::new()
        // Health & Authentication
        .route("/health", get(health::health_check))
        .route("/auth/session", post(auth::bootstrap_session))
        .route("/auth/onboarding", post(auth::complete_onboarding))
        .route("/auth/logout", post(auth::record_logout))
        .route("/dev/switch-role", post(auth::dev_switch_role))
        .route(
            "/users/me",
            get(users::get_current_user).patch(users::update_current_user),
        )
        // Donor Management (Module 2)
        .route(
            "/donors/me",
            get(donor::get_my_donor_profile).put(donor::upsert_my_donor_profile),
        )
        .route("/donors/me/history", get(donor::get_my_donor_history))
        // Emergency Blood Requests & Consent-Based Location Sharing (Modules 3 & 6)
        .route(
            "/requests",
            get(requests::list_requests).post(requests::create_request),
        )
        .route("/requests/:id/status", patch(requests::update_request_status))
        .route("/requests/:id/respond", post(requests::respond_to_request))
        .route(
            "/requests/:id/locations",
            get(requests::list_request_locations),
        )
        .route(
            "/locations/:perm_id",
            delete(requests::revoke_location_permission),
        )
        // Blood Bank Inventory, FEFO & Expiry Monitoring (Modules 4 & 5)
        .route("/inventory/components", get(inventory::list_component_rules))
        .route(
            "/inventory/units",
            get(inventory::list_units_fefo).post(inventory::create_unit),
        )
        .route(
            "/inventory/units/:id/status",
            patch(inventory::update_unit_status),
        )
        .route("/inventory/expiry-report", get(inventory::get_expiry_report))
        .route(
            "/inventory/expiry-sweep",
            post(inventory::trigger_expiry_sweep),
        )
        .route("/inventory/transactions", get(inventory::list_transactions))
        // Verified Facility Discovery (Module 6)
        .route("/facilities", get(facilities::list_verified_facilities))
        // Notifications
        .route("/notifications", get(notifications::list_my_notifications))
        .route("/notifications/:id/read", patch(notifications::mark_read))
        // Unified Agentic AI Assistant (Module 10)
        .route("/assistant/session", get(agent::get_session))
        .route("/assistant/message", post(agent::send_message))
        .route("/assistant/confirm", post(agent::confirm_action))
        // Platform Administration
        .route("/admin/users", get(users::admin_list_users))
        .route(
            "/admin/pending-verifications",
            get(admin::list_pending_verifications),
        )
        .route(
            "/admin/verifications/:user_id",
            post(admin::decide_verification),
        )
        .route("/admin/audit-logs", get(admin::list_audit_logs));

    Ok(Router::new()
        .nest("/api/v1", api_v1)
        .layer(cors)
        .layer(trace)
        .with_state(state))
}
