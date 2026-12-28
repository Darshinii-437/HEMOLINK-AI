use axum::extract::State;
use axum::Json;
use chrono::Utc;
use uuid::Uuid;

use crate::auth::middleware::{AuthenticatedUser, VerifiedFirebaseToken};
use crate::error::AppError;
use crate::models::user::{
    compute_next_step, AccountStatus, AuditEvent, LanguageCode, OnboardingRequest,
    OrganizationDetails, SessionResponse, UserRecord, UserResponse, VerificationStatus,
};
use crate::state::AppState;

/// Verifies the Firebase ID token, creates or refreshes the user profile, and returns `nextStep`.
pub async fn bootstrap_session(
    State(state): State<AppState>,
    VerifiedFirebaseToken(identity): VerifiedFirebaseToken,
) -> Result<Json<SessionResponse>, AppError> {
    let now = Utc::now();

    let (record, action) = match state.users.find_by_firebase_uid(&identity.uid).await? {
        Some(mut existing) => {
            existing.email = if identity.email.is_empty() {
                existing.email
            } else {
                identity.email.clone()
            };
            existing.email_verified = identity.email_verified;
            if existing.display_name.trim().is_empty() {
                if let Some(name) = identity.display_name.clone() {
                    existing.display_name = name;
                }
            }
            if identity.photo_url.is_some() {
                existing.photo_url = identity.photo_url.clone();
            }
            // In development preview mode (`REQUIRE_ORG_VERIFICATION=false`), unlock pending org accounts automatically.
            if !state.config.require_org_verification
                && existing.account_status == AccountStatus::PendingVerification
            {
                if let Some(req_role) = existing.requested_role {
                    if req_role.is_organization() {
                        existing.verified_role = Some(req_role);
                        existing.account_status = AccountStatus::Active;
                        existing.verification_status = VerificationStatus::NotRequired;
                    }
                }
            }
            existing.last_login_at = now;
            existing.updated_at = now;
            let saved = state.users.upsert(existing).await?;
            (saved, "auth.session_verified")
        }
        None => {
            if identity.email.trim().is_empty() {
                return Err(AppError::InvalidToken(
                    "Google account email claim is missing".to_string(),
                ));
            }

            let initial_name = identity
                .display_name
                .clone()
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| {
                    identity
                        .email
                        .split('@')
                        .next()
                        .unwrap_or("User")
                        .to_string()
                });

            let created = UserRecord {
                id: Uuid::new_v4(),
                firebase_uid: identity.uid.clone(),
                email: identity.email.clone(),
                email_verified: identity.email_verified,
                display_name: initial_name,
                photo_url: identity.photo_url.clone(),
                phone: None,
                preferred_language: LanguageCode::En,
                requested_role: None,
                verified_role: None,
                account_status: AccountStatus::OnboardingRequired,
                verification_status: VerificationStatus::NotRequired,
                organization: None,
                onboarding_completed: false,
                created_at: now,
                updated_at: now,
                last_login_at: now,
            };
            let saved = state.users.upsert(created).await?;
            (saved, "auth.profile_bootstrapped")
        }
    };

    state
        .audits
        .append(AuditEvent {
            id: Uuid::new_v4(),
            actor_user_id: Some(record.id),
            firebase_uid: record.firebase_uid.clone(),
            action: action.to_string(),
            outcome: "success".to_string(),
            detail: format!("status={:?}", record.account_status),
            occurred_at: now,
        })
        .await?;

    let next_step = compute_next_step(&record);
    Ok(Json(SessionResponse {
        user: UserResponse::from(record),
        next_step,
    }))
}

/// Completes first-time onboarding while strictly preventing privilege escalation.
pub async fn complete_onboarding(
    State(state): State<AppState>,
    AuthenticatedUser(mut user): AuthenticatedUser,
    Json(payload): Json<OnboardingRequest>,
) -> Result<Json<SessionResponse>, AppError> {
    let now = Utc::now();

    if user.onboarding_completed {
        return Err(AppError::Conflict(
            "Onboarding has already been completed for this account.".to_string(),
        ));
    }

    if !payload.role.is_individual_self_assignable() && !payload.role.is_organization() {
        state
            .audits
            .append(AuditEvent {
                id: Uuid::new_v4(),
                actor_user_id: Some(user.id),
                firebase_uid: user.firebase_uid.clone(),
                action: "auth.onboarding_rejected_role".to_string(),
                outcome: "denied".to_string(),
                detail: format!("Attempted disallowed self-assignment: {:?}", payload.role),
                occurred_at: now,
            })
            .await?;

        return Err(AppError::forbidden(
            "role_not_self_assignable",
            "Administrator privileges cannot be requested through self-onboarding.",
        ));
    }

    let display_name = payload.display_name.trim();
    if display_name.len() < 2 || display_name.len() > 120 {
        return Err(AppError::BadRequest(
            "Display name must be between 2 and 120 characters.".to_string(),
        ));
    }

    let phone = normalize_optional_phone(payload.phone.as_deref())?;

    let organization = if payload.role.is_organization() {
        let org_name = require_trimmed_field(
            payload.organization_name.as_deref(),
            "Organization name",
            2,
            160,
        )?;
        let license = require_trimmed_field(
            payload.license_number.as_deref(),
            "Registration / license number",
            3,
            80,
        )?;
        let city = require_trimmed_field(payload.city.as_deref(), "City", 2, 80)?;
        let address = payload
            .address
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(|s| s.chars().take(255).collect::<String>());

        Some(OrganizationDetails {
            organization_name: org_name,
            license_number: license,
            city,
            address,
        })
    } else {
        None
    };

    user.display_name = display_name.to_string();
    user.phone = phone;
    if let Some(lang) = payload.preferred_language {
        user.preferred_language = lang;
    }
    user.requested_role = Some(payload.role);
    user.organization = organization;
    user.onboarding_completed = true;
    user.updated_at = now;

    // Security invariant:
    // In production (`require_org_verification == true`), selecting Hospital or Blood Bank
    // NEVER grants verified facility privileges until separate admin approval.
    // During development preview (`REQUIRE_ORG_VERIFICATION=false`, disallowed in production),
    // org roles activate immediately so all dashboards can be tested before final verification lock.
    let audit_action = if payload.role.is_organization() && state.config.require_org_verification {
        user.verified_role = None;
        user.account_status = AccountStatus::PendingVerification;
        user.verification_status = VerificationStatus::Pending;
        "auth.onboarding_org_pending_verification"
    } else if payload.role.is_organization() {
        user.verified_role = Some(payload.role);
        user.account_status = AccountStatus::Active;
        user.verification_status = VerificationStatus::NotRequired;
        "auth.onboarding_org_dev_preview_active"
    } else {
        user.verified_role = Some(payload.role);
        user.account_status = AccountStatus::Active;
        user.verification_status = VerificationStatus::NotRequired;
        "auth.onboarding_completed"
    };

    let saved = state.users.upsert(user).await?;

    state
        .audits
        .append(AuditEvent {
            id: Uuid::new_v4(),
            actor_user_id: Some(saved.id),
            firebase_uid: saved.firebase_uid.clone(),
            action: audit_action.to_string(),
            outcome: "success".to_string(),
            detail: format!("requested_role={:?}", saved.requested_role),
            occurred_at: now,
        })
        .await?;

    let next_step = compute_next_step(&saved);
    Ok(Json(SessionResponse {
        user: UserResponse::from(saved),
        next_step,
    }))
}

pub async fn record_logout(
    State(state): State<AppState>,
    VerifiedFirebaseToken(identity): VerifiedFirebaseToken,
) -> Result<Json<serde_json::Value>, AppError> {
    let user = state.users.find_by_firebase_uid(&identity.uid).await?;
    state
        .audits
        .append(AuditEvent {
            id: Uuid::new_v4(),
            actor_user_id: user.as_ref().map(|u| u.id),
            firebase_uid: identity.uid,
            action: "auth.logout".to_string(),
            outcome: "success".to_string(),
            detail: "User signed out".to_string(),
            occurred_at: Utc::now(),
        })
        .await?;

    Ok(Json(serde_json::json!({ "status": "logged_out" })))
}

#[derive(Debug, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DevSwitchRoleRequest {
    pub role: crate::models::user::UserRole,
}

/// Development-only endpoint allowing a signed-in user to preview Donor, Patient, Hospital,
/// and Blood Bank workspaces without separate Google accounts.
/// Strictly disabled in production or when `REQUIRE_ORG_VERIFICATION=true`.
pub async fn dev_switch_role(
    State(state): State<AppState>,
    AuthenticatedUser(mut user): AuthenticatedUser,
    Json(payload): Json<DevSwitchRoleRequest>,
) -> Result<Json<SessionResponse>, AppError> {
    if state.config.environment.is_production() || state.config.require_org_verification {
        return Err(AppError::forbidden(
            "dev_switcher_disabled",
            "Role switching is disabled in this environment.",
        ));
    }

    if payload.role == crate::models::user::UserRole::Admin {
        return Err(AppError::forbidden(
            "role_not_self_assignable",
            "Admin privileges cannot be switched via preview mode.",
        ));
    }

    let now = Utc::now();
    user.requested_role = Some(payload.role);
    user.verified_role = Some(payload.role);
    user.account_status = AccountStatus::Active;
    user.verification_status = VerificationStatus::NotRequired;
    user.onboarding_completed = true;
    if payload.role.is_organization() && user.organization.is_none() {
        user.organization = Some(OrganizationDetails {
            organization_name: if payload.role == crate::models::user::UserRole::Hospital {
                "City Care Hospital (Demo)".to_string()
            } else {
                "HEMO LINK Blood Centre (Demo)".to_string()
            },
            license_number: "DEMO-DEV-001".to_string(),
            city: "Chennai".to_string(),
            address: Some("Demo Workspace".to_string()),
        });
    }
    user.updated_at = now;
    let saved = state.users.upsert(user).await?;

    state
        .audits
        .append(AuditEvent {
            id: Uuid::new_v4(),
            actor_user_id: Some(saved.id),
            firebase_uid: saved.firebase_uid.clone(),
            action: "dev.role_switched".to_string(),
            outcome: "success".to_string(),
            detail: format!("role={:?}", payload.role),
            occurred_at: now,
        })
        .await?;

    let next_step = compute_next_step(&saved);
    Ok(Json(SessionResponse {
        user: UserResponse::from(saved),
        next_step,
    }))
}

pub fn normalize_optional_phone(raw: Option<&str>) -> Result<Option<String>, AppError> {
    let Some(value) = raw else {
        return Ok(None);
    };
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.len() < 7 || trimmed.len() > 20 {
        return Err(AppError::BadRequest(
            "Phone number must be between 7 and 20 characters.".to_string(),
        ));
    }
    let valid_chars = trimmed
        .chars()
        .all(|c| c.is_ascii_digit() || matches!(c, '+' | '-' | ' ' | '(' | ')'));
    if !valid_chars {
        return Err(AppError::BadRequest(
            "Phone number contains invalid characters.".to_string(),
        ));
    }
    Ok(Some(trimmed.to_string()))
}

fn require_trimmed_field(
    raw: Option<&str>,
    label: &str,
    min_len: usize,
    max_len: usize,
) -> Result<String, AppError> {
    let value = raw.unwrap_or("").trim();
    if value.len() < min_len || value.len() > max_len {
        return Err(AppError::BadRequest(format!(
            "{label} is required and must be between {min_len} and {max_len} characters."
        )));
    }
    Ok(value.to_string())
}
