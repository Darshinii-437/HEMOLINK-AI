use axum::extract::State;
use axum::Json;

use crate::agent::orchestrator;
use crate::auth::middleware::AuthenticatedUser;
use crate::error::AppError;
use crate::models::domain::{
    AssistantConfirmRequest, AssistantMessageRequest, AssistantResponse, ConversationSession,
};
use crate::state::AppState;

pub async fn get_session(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<ConversationSession>, AppError> {
    let session = state.domain.get_or_create_session(user.id).await?;
    Ok(Json(session))
}

pub async fn send_message(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Json(payload): Json<AssistantMessageRequest>,
) -> Result<Json<AssistantResponse>, AppError> {
    let resp = orchestrator::process_message(&state, &user, payload).await?;
    Ok(Json(resp))
}

pub async fn confirm_action(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Json(payload): Json<AssistantConfirmRequest>,
) -> Result<Json<AssistantResponse>, AppError> {
    let resp = orchestrator::confirm_action(&state, &user, payload).await?;
    Ok(Json(resp))
}
