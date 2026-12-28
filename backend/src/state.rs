use std::sync::Arc;

use crate::auth::verifier::TokenVerifier;
use crate::config::AppConfig;
use crate::db::{AuditRepository, DomainRepository, UserRepository};

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<AppConfig>,
    pub verifier: Arc<dyn TokenVerifier>,
    pub users: Arc<dyn UserRepository>,
    pub audits: Arc<dyn AuditRepository>,
    pub domain: Arc<dyn DomainRepository>,
}
