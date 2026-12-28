use std::env;

use thiserror::Error;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Environment {
    Development,
    Staging,
    Production,
}

impl std::fmt::Display for Environment {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Environment::Development => write!(f, "development"),
            Environment::Staging => write!(f, "staging"),
            Environment::Production => write!(f, "production"),
        }
    }
}

impl Environment {
    pub fn parse(raw: &str) -> Result<Self, ConfigError> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "development" | "dev" | "test" => Ok(Self::Development),
            "staging" => Ok(Self::Staging),
            "production" | "prod" => Ok(Self::Production),
            other => Err(ConfigError::InvalidValue {
                key: "APP_ENV",
                reason: format!("expected development|staging|production, got '{other}'"),
            }),
        }
    }

    pub fn is_production(&self) -> bool {
        matches!(self, Self::Production)
    }
}

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub environment: Environment,
    pub host: String,
    pub port: u16,
    pub firebase_project_id: String,
    pub allowed_origins: Vec<String>,
    pub firebase_auth_emulator_host: Option<String>,
    /// When false (development/demo ONLY), Hospital & Blood Bank onboarding activates immediately.
    /// Production MUST run with `true` (enforced fail-closed at startup).
    pub require_org_verification: bool,
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum ConfigError {
    #[error("missing required environment variable `{0}`")]
    Missing(&'static str),

    #[error("invalid value for `{key}`: {reason}")]
    InvalidValue { key: &'static str, reason: String },

    #[error("security policy violation: FIREBASE_AUTH_EMULATOR_HOST cannot be set in production")]
    EmulatorForbiddenInProduction,

    #[error("security policy violation: REQUIRE_ORG_VERIFICATION cannot be false in production")]
    OrgVerificationRequiredInProduction,
}

impl AppConfig {
    pub fn from_env() -> Result<Self, ConfigError> {
        let env_raw = env::var("APP_ENV").unwrap_or_else(|_| "development".to_string());
        let environment = Environment::parse(&env_raw)?;

        let host = env::var("HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
        let port_raw = env::var("PORT").unwrap_or_else(|_| "8080".to_string());
        let port = port_raw.parse::<u16>().map_err(|_| ConfigError::InvalidValue {
            key: "PORT",
            reason: format!("'{port_raw}' is not a valid TCP port"),
        })?;

        let firebase_project_id = env::var("FIREBASE_PROJECT_ID")
            .map_err(|_| ConfigError::Missing("FIREBASE_PROJECT_ID"))?
            .trim()
            .to_string();

        if firebase_project_id.is_empty()
            || firebase_project_id.contains("replace-with")
            || firebase_project_id.len() > 64
        {
            return Err(ConfigError::InvalidValue {
                key: "FIREBASE_PROJECT_ID",
                reason: "must be set to a valid Firebase project ID".to_string(),
            });
        }

        let allowed_origins_raw = env::var("ALLOWED_ORIGINS")
            .unwrap_or_else(|_| "http://localhost:5173,http://127.0.0.1:5173".to_string());
        let allowed_origins = parse_allowed_origins(&allowed_origins_raw)?;

        let emulator = env::var("FIREBASE_AUTH_EMULATOR_HOST")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty());

        let require_org_verification = match env::var("REQUIRE_ORG_VERIFICATION") {
            Ok(v) => !matches!(v.trim().to_ascii_lowercase().as_str(), "false" | "0" | "no"),
            Err(_) => true,
        };

        Self::validate_security_policy(
            &environment,
            emulator.as_deref(),
            require_org_verification,
        )?;

        Ok(Self {
            environment,
            host,
            port,
            firebase_project_id,
            allowed_origins,
            firebase_auth_emulator_host: emulator,
            require_org_verification,
        })
    }

    /// Fail-closed checks for production deployments.
    pub fn validate_security_policy(
        environment: &Environment,
        emulator_host: Option<&str>,
        require_org_verification: bool,
    ) -> Result<(), ConfigError> {
        if environment.is_production() && emulator_host.is_some() {
            return Err(ConfigError::EmulatorForbiddenInProduction);
        }
        if environment.is_production() && !require_org_verification {
            return Err(ConfigError::OrgVerificationRequiredInProduction);
        }
        Ok(())
    }
}

pub fn parse_allowed_origins(raw: &str) -> Result<Vec<String>, ConfigError> {
    let origins: Vec<String> = raw
        .split(',')
        .map(|s| s.trim().trim_end_matches('/').to_string())
        .filter(|s| !s.is_empty())
        .collect();

    if origins.is_empty() {
        return Err(ConfigError::InvalidValue {
            key: "ALLOWED_ORIGINS",
            reason: "at least one explicit origin is required".to_string(),
        });
    }

    for origin in &origins {
        if origin == "*" {
            return Err(ConfigError::InvalidValue {
                key: "ALLOWED_ORIGINS",
                reason: "wildcard '*' is forbidden when credentials are enabled".to_string(),
            });
        }
        if !origin.starts_with("http://") && !origin.starts_with("https://") {
            return Err(ConfigError::InvalidValue {
                key: "ALLOWED_ORIGINS",
                reason: format!("origin '{origin}' must include http:// or https:// scheme"),
            });
        }
    }

    Ok(origins)
}
