use axum::extract::State;
use axum::Json;
use chrono::Utc;
use uuid::Uuid;

use crate::auth::middleware::{AuthenticatedUser, RequireAdmin};
use crate::error::AppError;
use crate::models::user::{
    AccountStatus, AuditEvent, UpdateProfileRequest, UserResponse,
};
use crate::routes::auth::normalize_optional_phone;
use crate::state::AppState;

pub async fn get_current_user(AuthenticatedUser(user): AuthenticatedUser) -> Json<UserResponse> {
    Json(UserResponse::from(user))
}

/// Self-service profile updates. Role, verification status, and account status are immutable here.
pub async fn update_current_user(
    State(state): State<AppState>,
    AuthenticatedUser(mut user): AuthenticatedUser,
    Json(payload): Json<UpdateProfileRequest>,
) -> Result<Json<UserResponse>, AppError> {
    if user.account_status != AccountStatus::Active {
        return Err(AppError::forbidden(
            "account_not_active",
            "Profile updates require an active account.",
        ));
    }

    if let Some(name_raw) = payload.display_name {
        let name = name_raw.trim();
        if name.len() < 2 || name.len() > 120 {
            return Err(AppError::BadRequest(
                "Display name must be between 2 and 120 characters.".to_string(),
            ));
        }
        user.display_name = name.to_string();
    }

    if payload.phone.is_some() {
        user.phone = normalize_optional_phone(payload.phone.as_deref())?;
    }

    if let Some(lang) = payload.preferred_language {
        user.preferred_language = lang;
    }

    user.updated_at = Utc::now();
    let saved = state.users.upsert(user).await?;

    state
        .audits
        .append(AuditEvent {
            id: Uuid::new_v4(),
            actor_user_id: Some(saved.id),
            firebase_uid: saved.firebase_uid.clone(),
            action: "user.profile_updated".to_string(),
            outcome: "success".to_string(),
            detail: "Updated self-service profile fields".to_string(),
            occurred_at: saved.updated_at,
        })
        .await?;

    Ok(Json(UserResponse::from(saved)))
}

/// Protected endpoint verifying that RBAC denies non-admin and pending org users.
pub async fn admin_list_users(
    State(state): State<AppState>,
    RequireAdmin(_admin): RequireAdmin,
) -> Result<Json<Vec<UserResponse>>, AppError> {
    let all = state.users.list_all().await?;
    Ok(Json(all.into_iter().map(UserResponse::from).collect()))
}
