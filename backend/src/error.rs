use axum::response::{IntoResponse, Response};
use axum::Json;
use http::StatusCode;
use serde::Serialize;
use thiserror::Error;
use tracing::{error, warn};

#[derive(Debug, Serialize)]
pub struct ErrorBody {
    pub code: &'static str,
    pub message: String,
}

#[derive(Debug, Serialize)]
pub struct ErrorResponse {
    pub error: ErrorBody,
}

#[derive(Debug, Error)]
pub enum AppError {
    #[error("missing or malformed Authorization header")]
    MissingToken,

    #[error("invalid or expired authentication token: {0}")]
    InvalidToken(String),

    #[error("authentication provider temporarily unavailable")]
    JwksUnavailable,

    #[error("forbidden: {code}: {message}")]
    Forbidden {
        code: &'static str,
        message: String,
    },

    #[error("validation error: {0}")]
    BadRequest(String),

    #[error("resource not found: {0}")]
    NotFound(String),

    #[error("conflict: {0}")]
    Conflict(String),

    #[error("internal error: {0}")]
    Internal(String),
}

impl AppError {
    pub fn forbidden(code: &'static str, message: impl Into<String>) -> Self {
        Self::Forbidden {
            code,
            message: message.into(),
        }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, code, public_message) = match &self {
            AppError::MissingToken => (
                StatusCode::UNAUTHORIZED,
                "auth_missing_token",
                "Authentication required. Please sign in with Google.".to_string(),
            ),
            AppError::InvalidToken(reason) => {
                // Log reason internally without exposing raw token material.
                warn!(reason = %reason, "Rejected Firebase ID token");
                (
                    StatusCode::UNAUTHORIZED,
                    "auth_invalid_token",
                    "Your session could not be verified or has expired. Please sign in again."
                        .to_string(),
                )
            }
            AppError::JwksUnavailable => (
                StatusCode::SERVICE_UNAVAILABLE,
                "auth_provider_unavailable",
                "Identity verification service is temporarily unavailable. Please retry."
                    .to_string(),
            ),
            AppError::Forbidden { code, message } => {
                (StatusCode::FORBIDDEN, *code, message.clone())
            }
            AppError::BadRequest(msg) => (StatusCode::BAD_REQUEST, "validation_error", msg.clone()),
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, "not_found", msg.clone()),
            AppError::Conflict(msg) => (StatusCode::CONFLICT, "conflict", msg.clone()),
            AppError::Internal(detail) => {
                error!(detail = %detail, "Unhandled internal server error");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "internal_error",
                    "An unexpected error occurred. Please try again later.".to_string(),
                )
            }
        };

        let body = ErrorResponse {
            error: ErrorBody {
                code,
                message: public_message,
            },
        };
        (status, Json(body)).into_response()
    }
}
