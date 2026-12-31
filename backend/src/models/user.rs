use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum UserRole {
    Donor,
    Patient,
    Hospital,
    BloodBank,
    Admin,
}

impl UserRole {
    pub fn is_organization(&self) -> bool {
        matches!(self, Self::Hospital | Self::BloodBank)
    }

    pub fn is_individual_self_assignable(&self) -> bool {
        matches!(self, Self::Donor | Self::Patient)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AccountStatus {
    OnboardingRequired,
    PendingVerification,
    Active,
    VerificationRejected,
    Suspended,
    Deactivated,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VerificationStatus {
    NotRequired,
    Pending,
    Verified,
    Rejected,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LanguageCode {
    En,
    Ta,
    Hi,
}

impl Default for LanguageCode {
    fn default() -> Self {
        Self::En
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OrganizationDetails {
    pub organization_name: String,
    pub license_number: String,
    pub city: String,
    pub address: Option<String>,
}

/// Core application user record. Maps 1:1 to the normalized `users` table in Phase 4 MySQL.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserRecord {
    pub id: Uuid,
    pub firebase_uid: String,
    pub email: String,
    pub email_verified: bool,
    pub display_name: String,
    pub photo_url: Option<String>,
    pub phone: Option<String>,
    pub preferred_language: LanguageCode,
    pub requested_role: Option<UserRole>,
    /// Authoritative role granted by the platform.
    /// Remains `None` for unverified hospitals/blood banks until separate admin approval.
    pub verified_role: Option<UserRole>,
    pub account_status: AccountStatus,
    pub verification_status: VerificationStatus,
    pub organization: Option<OrganizationDetails>,
    pub onboarding_completed: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub last_login_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserResponse {
    pub id: Uuid,
    pub firebase_uid: String,
    pub email: String,
    pub email_verified: bool,
    pub display_name: String,
    pub photo_url: Option<String>,
    pub phone: Option<String>,
    pub preferred_language: LanguageCode,
    pub requested_role: Option<UserRole>,
    pub verified_role: Option<UserRole>,
    pub account_status: AccountStatus,
    pub verification_status: VerificationStatus,
    pub organization: Option<OrganizationDetails>,
    pub onboarding_completed: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub last_login_at: DateTime<Utc>,
}

impl From<UserRecord> for UserResponse {
    fn from(u: UserRecord) -> Self {
        Self {
            id: u.id,
            firebase_uid: u.firebase_uid,
            email: u.email,
            email_verified: u.email_verified,
            display_name: u.display_name,
            photo_url: u.photo_url,
            phone: u.phone,
            preferred_language: u.preferred_language,
            requested_role: u.requested_role,
            verified_role: u.verified_role,
            account_status: u.account_status,
            verification_status: u.verification_status,
            organization: u.organization,
            onboarding_completed: u.onboarding_completed,
            created_at: u.created_at,
            updated_at: u.updated_at,
            last_login_at: u.last_login_at,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum NextStep {
    Onboarding,
    VerificationPending,
    Dashboard,
    AccountRestricted,
}

pub fn compute_next_step(user: &UserRecord) -> NextStep {
    match user.account_status {
        AccountStatus::OnboardingRequired => NextStep::Onboarding,
        AccountStatus::PendingVerification | AccountStatus::VerificationRejected => {
            NextStep::VerificationPending
        }
        AccountStatus::Suspended | AccountStatus::Deactivated => NextStep::AccountRestricted,
        AccountStatus::Active => {
            if user.verified_role.is_some() {
                NextStep::Dashboard
            } else {
                NextStep::Onboarding
            }
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionResponse {
    pub user: UserResponse,
    pub next_step: NextStep,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OnboardingRequest {
    pub display_name: String,
    pub phone: Option<String>,
    pub preferred_language: Option<LanguageCode>,
    pub role: UserRole,
    pub organization_name: Option<String>,
    pub license_number: Option<String>,
    pub city: Option<String>,
    pub address: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProfileRequest {
    pub display_name: Option<String>,
    pub phone: Option<String>,
    pub preferred_language: Option<LanguageCode>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditEvent {
    pub id: Uuid,
    pub actor_user_id: Option<Uuid>,
    pub firebase_uid: String,
    pub action: String,
    pub outcome: String,
    pub detail: String,
    pub occurred_at: DateTime<Utc>,
}
