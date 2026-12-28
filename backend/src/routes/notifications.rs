use axum::extract::{Path, State};
use axum::Json;
use uuid::Uuid;

use crate::auth::middleware::AuthenticatedUser;
use crate::error::AppError;
use crate::models::domain::NotificationRecord;
use crate::state::AppState;

pub async fn list_my_notifications(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<Vec<NotificationRecord>>, AppError> {
    let items = state.domain.list_notifications_for_user(user.id).await?;
    Ok(Json(items))
}

pub async fn mark_read(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Path(notif_id): Path<Uuid>,
) -> Result<Json<NotificationRecord>, AppError> {
    let updated = state
        .domain
        .mark_notification_read(notif_id, user.id)
        .await?
        .ok_or_else(|| AppError::NotFound("Notification not found.".to_string()))?;
    Ok(Json(updated))
}
