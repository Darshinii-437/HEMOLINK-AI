use axum::async_trait;
use axum::extract::{FromRef, FromRequestParts};
use http::header::AUTHORIZATION;
use http::request::Parts;

use crate::auth::verifier::VerifiedIdentity;
use crate::error::AppError;
use crate::models::user::{AccountStatus, UserRecord, UserRole};
use crate::state::AppState;

/// Extracts and verifies the Firebase ID Token from `Authorization: Bearer <token>`.
#[derive(Debug, Clone)]
pub struct VerifiedFirebaseToken(pub VerifiedIdentity);

#[async_trait]
impl<S> FromRequestParts<S> for VerifiedFirebaseToken
where
    AppState: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let app_state = AppState::from_ref(state);
        let auth_header = parts
            .headers
            .get(AUTHORIZATION)
            .and_then(|h| h.to_str().ok())
            .ok_or(AppError::MissingToken)?;

        let token = auth_header
            .strip_prefix("Bearer ")
            .or_else(|| auth_header.strip_prefix("bearer "))
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .ok_or(AppError::MissingToken)?;

        let identity = app_state.verifier.verify_id_token(token).await?;
        Ok(Self(identity))
    }
}

/// Verified application user loaded from the authoritative backend store.
/// Rejects suspended or deactivated accounts automatically.
#[derive(Debug, Clone)]
pub struct AuthenticatedUser(pub UserRecord);

#[async_trait]
impl<S> FromRequestParts<S> for AuthenticatedUser
where
    AppState: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let VerifiedFirebaseToken(identity) =
            VerifiedFirebaseToken::from_request_parts(parts, state).await?;
        let app_state = AppState::from_ref(state);

        let user = app_state
            .users
            .find_by_firebase_uid(&identity.uid)
            .await?
            .ok_or_else(|| {
                AppError::forbidden(
                    "profile_not_initialized",
                    "Account profile is not initialized yet. Please sign in again.",
                )
            })?;

        match user.account_status {
            AccountStatus::Suspended => Err(AppError::forbidden(
                "account_suspended",
                "Your account has been suspended by platform administration.",
            )),
            AccountStatus::Deactivated => Err(AppError::forbidden(
                "account_deactivated",
                "Your account has been deactivated.",
            )),
            _ => Ok(Self(user)),
        }
    }
}

/// RBAC extractor requiring an ACTIVE account with a backend-VERIFIED `Admin` role.
#[derive(Debug, Clone)]
pub struct RequireAdmin(pub UserRecord);

#[async_trait]
impl<S> FromRequestParts<S> for RequireAdmin
where
    AppState: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let AuthenticatedUser(user) = AuthenticatedUser::from_request_parts(parts, state).await?;
        ensure_verified_role(&user, &[UserRole::Admin])?;
        Ok(Self(user))
    }
}

/// RBAC helper reusable by future Phase 5/6 hospital, blood-bank, and donor routes.
pub fn ensure_verified_role(user: &UserRecord, allowed: &[UserRole]) -> Result<(), AppError> {
    if user.account_status != AccountStatus::Active {
        return Err(AppError::forbidden(
            "account_not_active",
            "Your account is not active or is awaiting organization verification.",
        ));
    }

    match user.verified_role {
        Some(role) if allowed.contains(&role) => Ok(()),
        _ => Err(AppError::forbidden(
            "insufficient_role",
            "You do not have the verified permissions required to access this resource.",
        )),
    }
}
