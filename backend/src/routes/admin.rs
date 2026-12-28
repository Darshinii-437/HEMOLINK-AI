use axum::extract::{Path, State};
use axum::Json;
use chrono::Utc;
use uuid::Uuid;

use crate::auth::middleware::RequireAdmin;
use crate::error::AppError;
use crate::models::domain::{AdminVerificationDecision, NotificationRecord};
use crate::models::user::{
    AccountStatus, AuditEvent, LanguageCode, UserResponse, VerificationStatus,
};
use crate::state::AppState;

pub async fn list_pending_verifications(
    State(state): State<AppState>,
    RequireAdmin(_admin): RequireAdmin,
) -> Result<Json<Vec<UserResponse>>, AppError> {
    let all = state.users.list_all().await?;
    let pending = all
        .into_iter()
        .filter(|u| u.account_status == AccountStatus::PendingVerification)
        .map(UserResponse::from)
        .collect();
    Ok(Json(pending))
}

pub async fn decide_verification(
    State(state): State<AppState>,
    RequireAdmin(admin): RequireAdmin,
    Path(target_user_id): Path<Uuid>,
    Json(payload): Json<AdminVerificationDecision>,
) -> Result<Json<UserResponse>, AppError> {
    let mut target = state
        .users
        .find_by_id(target_user_id)
        .await?
        .ok_or_else(|| AppError::NotFound("Target user not found.".to_string()))?;

    let Some(req_role) = target.requested_role else {
        return Err(AppError::BadRequest(
            "User has not requested an organization role.".to_string(),
        ));
    };
    if !req_role.is_organization() {
        return Err(AppError::BadRequest(
            "Only hospital and blood bank accounts undergo organization verification.".to_string(),
        ));
    }

    let now = Utc::now();
    if payload.approve {
        target.verified_role = Some(req_role);
        target.account_status = AccountStatus::Active;
        target.verification_status = VerificationStatus::Verified;
    } else {
        target.verified_role = None;
        target.account_status = AccountStatus::VerificationRejected;
        target.verification_status = VerificationStatus::Rejected;
    }
    target.updated_at = now;
    let saved = state.users.upsert(target).await?;

    state
        .audits
        .append(AuditEvent {
            id: Uuid::new_v4(),
            actor_user_id: Some(admin.id),
            firebase_uid: admin.firebase_uid,
            action: if payload.approve {
                "admin.org_verification_approved".to_string()
            } else {
                "admin.org_verification_rejected".to_string()
            },
            outcome: "success".to_string(),
            detail: format!(
                "target={}, role={:?}, note={}",
                saved.id,
                req_role,
                payload.note.unwrap_or_default()
            ),
            occurred_at: now,
        })
        .await?;

    state
        .domain
        .create_notification(NotificationRecord {
            id: Uuid::new_v4(),
            recipient_user_id: saved.id,
            category: "verification_update".to_string(),
            severity: if payload.approve { "info" } else { "warning" }.to_string(),
            title: if payload.approve {
                "Organization verified"
            } else {
                "Organization verification rejected"
            }
            .to_string(),
            body: if payload.approve {
                "Your facility account has been approved by platform administration.".to_string()
            } else {
                "Your facility verification request was not approved. Please contact administration."
                    .to_string()
            },
            language: LanguageCode::En,
            related_entity_type: None,
            related_entity_id: None,
            read_at: None,
            created_at: now,
        })
        .await?;

    Ok(Json(UserResponse::from(saved)))
}

pub async fn list_audit_logs(
    State(state): State<AppState>,
    RequireAdmin(_admin): RequireAdmin,
) -> Result<Json<Vec<AuditEvent>>, AppError> {
    let logs = state.audits.list_recent(100).await?;
    Ok(Json(logs))
}
