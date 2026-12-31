use axum::extract::State;
use axum::Json;
use serde::Serialize;

use crate::state::AppState;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthResponse {
    pub status: &'static str,
    pub service: &'static str,
    pub phase: &'static str,
    pub environment: String,
    pub emulator_mode: bool,
    pub ai_provider: &'static str,
    pub storage_mode: &'static str,
}

pub async fn health_check(State(state): State<AppState>) -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "hemolink-backend",
        phase: "phase-1-authentication",
        environment: state.config.environment.to_string(),
        emulator_mode: state.config.firebase_auth_emulator_host.is_some(),
        ai_provider: crate::agent::llm::active_provider(),
        storage_mode: crate::db::persistence::active_storage_mode(),
    })
}
