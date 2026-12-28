use axum::extract::State;
use axum::Json;
use chrono::Utc;
use uuid::Uuid;

use crate::auth::middleware::{ensure_verified_role, AuthenticatedUser};
use crate::error::AppError;
use crate::models::domain::{DonorProfile, DonorResponseRecord, UpsertDonorProfileRequest};
use crate::models::user::{AuditEvent, UserRole};
use crate::state::AppState;

pub async fn get_my_donor_profile(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<Option<DonorProfile>>, AppError> {
    ensure_verified_role(&user, &[UserRole::Donor])?;
    let profile = state.domain.get_donor_profile(user.id).await?;
    Ok(Json(profile))
}

pub async fn upsert_my_donor_profile(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Json(payload): Json<UpsertDonorProfileRequest>,
) -> Result<Json<DonorProfile>, AppError> {
    ensure_verified_role(&user, &[UserRole::Donor])?;
    let city = payload.city.trim();
    if city.len() < 2 || city.len() > 80 {
        return Err(AppError::BadRequest(
            "City must be between 2 and 80 characters.".to_string(),
        ));
    }

    let now = Utc::now();
    let existing = state.domain.get_donor_profile(user.id).await?;
    let donation_count = existing.as_ref().map_or(0, |d| d.donation_count);

    let profile = DonorProfile {
        user_id: user.id,
        blood_group: payload.blood_group,
        city: city.to_string(),
        area: payload
            .area
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty()),
        availability_status: payload.availability_status,
        unavailable_until: payload.unavailable_until,
        consent_contact: payload.consent_contact,
        consent_emergency_alerts: payload.consent_emergency_alerts,
        consent_location_sharing: payload.consent_location_sharing,
        consent_updated_at: now,
        last_donated_date: payload.last_donated_date,
        donation_count,
        updated_at: now,
    };

    let saved = state.domain.upsert_donor_profile(profile).await?;
    state
        .audits
        .append(AuditEvent {
            id: Uuid::new_v4(),
            actor_user_id: Some(user.id),
            firebase_uid: user.firebase_uid,
            action: "donor.profile_updated".to_string(),
            outcome: "success".to_string(),
            detail: format!(
                "availability={:?}, alert_consent={}, loc_consent={}",
                saved.availability_status, saved.consent_emergency_alerts, saved.consent_location_sharing
            ),
            occurred_at: now,
        })
        .await?;

    Ok(Json(saved))
}

pub async fn get_my_donor_history(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<Vec<DonorResponseRecord>>, AppError> {
    ensure_verified_role(&user, &[UserRole::Donor])?;
    let list = state
        .domain
        .list_donor_responses(None, Some(user.id))
        .await?;
    Ok(Json(list))
}
