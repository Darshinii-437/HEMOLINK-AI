use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::models::user::{LanguageCode, UserRole};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BloodGroup {
    #[serde(rename = "A+")]
    APos,
    #[serde(rename = "A-")]
    ANeg,
    #[serde(rename = "B+")]
    BPos,
    #[serde(rename = "B-")]
    BNeg,
    #[serde(rename = "AB+")]
    ABPos,
    #[serde(rename = "AB-")]
    ABNeg,
    #[serde(rename = "O+")]
    OPos,
    #[serde(rename = "O-")]
    ONeg,
}

impl BloodGroup {
    pub fn as_str(&self) -> &'static str {
        match self {
            BloodGroup::APos => "A+",
            BloodGroup::ANeg => "A-",
            BloodGroup::BPos => "B+",
            BloodGroup::BNeg => "B-",
            BloodGroup::ABPos => "AB+",
            BloodGroup::ABNeg => "AB-",
            BloodGroup::OPos => "O+",
            BloodGroup::ONeg => "O-",
        }
    }

    pub fn parse_loose(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_uppercase().as_str() {
            "A+" | "A POSITIVE" | "A POS" => Some(Self::APos),
            "A-" | "A NEGATIVE" | "A NEG" => Some(Self::ANeg),
            "B+" | "B POSITIVE" | "B POS" => Some(Self::BPos),
            "B-" | "B NEGATIVE" | "B NEG" => Some(Self::BNeg),
            "AB+" | "AB POSITIVE" | "AB POS" => Some(Self::ABPos),
            "AB-" | "AB NEGATIVE" | "AB NEG" => Some(Self::ABNeg),
            "O+" | "O POSITIVE" | "O POS" => Some(Self::OPos),
            "O-" | "O NEGATIVE" | "O NEG" => Some(Self::ONeg),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AvailabilityStatus {
    Available,
    TemporarilyUnavailable,
    DoNotDisturb,
}

/// Voluntary donor profile. Availability NEVER implies clinical eligibility to donate.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DonorProfile {
    pub user_id: Uuid,
    pub blood_group: BloodGroup,
    pub city: String,
    pub area: Option<String>,
    pub availability_status: AvailabilityStatus,
    pub unavailable_until: Option<DateTime<Utc>>,
    pub consent_contact: bool,
    pub consent_emergency_alerts: bool,
    pub consent_location_sharing: bool,
    pub consent_updated_at: DateTime<Utc>,
    pub last_donated_date: Option<NaiveDate>,
    pub donation_count: u32,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertDonorProfileRequest {
    pub blood_group: BloodGroup,
    pub city: String,
    pub area: Option<String>,
    pub availability_status: AvailabilityStatus,
    pub unavailable_until: Option<DateTime<Utc>>,
    pub consent_contact: bool,
    pub consent_emergency_alerts: bool,
    pub consent_location_sharing: bool,
    pub last_donated_date: Option<NaiveDate>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BloodComponentRule {
    pub code: String,
    pub display_name: String,
    pub standard_shelf_life_days: u32,
    pub storage_condition: String,
    pub expiry_warning_days: u32,
    pub expiry_critical_hours: u32,
    pub reference_note: String,
}

pub fn default_component_rules() -> Vec<BloodComponentRule> {
    vec![
        BloodComponentRule {
            code: "whole_blood".to_string(),
            display_name: "Whole Blood".to_string(),
            standard_shelf_life_days: 35,
            storage_condition: "2°C to 6°C (CPDA-1 standard)".to_string(),
            expiry_warning_days: 7,
            expiry_critical_hours: 48,
            reference_note: "WHO / India NBTC CPDA-1 reference; facility SOP governs release."
                .to_string(),
        },
        BloodComponentRule {
            code: "prbc".to_string(),
            display_name: "Packed Red Blood Cells (PRBC)".to_string(),
            standard_shelf_life_days: 42,
            storage_condition: "2°C to 6°C (SAGM additive)".to_string(),
            expiry_warning_days: 7,
            expiry_critical_hours: 48,
            reference_note: "WHO / India NBTC SAGM reference; confirm bag label expiry."
                .to_string(),
        },
        BloodComponentRule {
            code: "platelets".to_string(),
            display_name: "Platelet Concentrate".to_string(),
            standard_shelf_life_days: 5,
            storage_condition: "20°C to 24°C with continuous agitation".to_string(),
            expiry_warning_days: 2,
            expiry_critical_hours: 24,
            reference_note: "Short shelf life — prioritize via FEFO and verify label."
                .to_string(),
        },
        BloodComponentRule {
            code: "ffp".to_string(),
            display_name: "Fresh Frozen Plasma (FFP)".to_string(),
            standard_shelf_life_days: 365,
            storage_condition: "≤ −18°C frozen storage".to_string(),
            expiry_warning_days: 30,
            expiry_critical_hours: 168,
            reference_note: "Verify freezer temperature log and bag label expiry.".to_string(),
        },
        BloodComponentRule {
            code: "cryoprecipitate".to_string(),
            display_name: "Cryoprecipitate".to_string(),
            standard_shelf_life_days: 365,
            storage_condition: "≤ −18°C frozen storage".to_string(),
            expiry_warning_days: 30,
            expiry_critical_hours: 168,
            reference_note: "Verify freezer temperature log and bag label expiry.".to_string(),
        },
    ]
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum UnitStatus {
    Available,
    Reserved,
    Issued,
    Expired,
    Discarded,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ExpiryRisk {
    Ok,
    Warning,
    Critical,
    Expired,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DataFreshness {
    Live,
    RecentlyUpdated,
    Stale,
}

pub fn compute_freshness(updated_at: DateTime<Utc>, now: DateTime<Utc>) -> DataFreshness {
    let mins = (now - updated_at).num_minutes();
    if mins <= 15 {
        DataFreshness::Live
    } else if mins <= 24 * 60 {
        DataFreshness::RecentlyUpdated
    } else {
        DataFreshness::Stale
    }
}

pub fn compute_expiry_risk(
    expiry_date: NaiveDate,
    component_code: &str,
    now_date: NaiveDate,
) -> ExpiryRisk {
    let days_left = (expiry_date - now_date).num_days();
    if days_left < 0 {
        return ExpiryRisk::Expired;
    }
    let rule = default_component_rules()
        .into_iter()
        .find(|r| r.code == component_code);
    let (warn_days, crit_days) = match rule {
        Some(r) => (r.expiry_warning_days as i64, ((r.expiry_critical_hours + 23) / 24) as i64),
        None => (7, 2),
    };
    if days_left <= crit_days {
        ExpiryRisk::Critical
    } else if days_left <= warn_days {
        ExpiryRisk::Warning
    } else {
        ExpiryRisk::Ok
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BloodUnit {
    pub id: Uuid,
    pub blood_bank_user_id: Uuid,
    pub blood_bank_name: String,
    pub city: String,
    pub unit_code: String,
    pub blood_group: BloodGroup,
    pub component_code: String,
    pub collection_date: NaiveDate,
    pub expiry_date: NaiveDate,
    pub status: UnitStatus,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BloodUnitView {
    #[serde(flatten)]
    pub unit: BloodUnit,
    pub days_until_expiry: i64,
    pub expiry_risk: ExpiryRisk,
    pub freshness: DataFreshness,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateBloodUnitRequest {
    pub unit_code: String,
    pub blood_group: BloodGroup,
    pub component_code: String,
    pub collection_date: NaiveDate,
    pub expiry_date: Option<NaiveDate>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateUnitStatusRequest {
    pub status: UnitStatus,
    pub reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InventoryTransaction {
    pub id: Uuid,
    pub unit_id: Uuid,
    pub blood_bank_user_id: Uuid,
    pub actor_user_id: Option<Uuid>,
    pub action: String,
    pub previous_status: Option<UnitStatus>,
    pub new_status: UnitStatus,
    pub reason: Option<String>,
    pub occurred_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExpiryReport {
    pub generated_at: DateTime<Utc>,
    pub expired_count: usize,
    pub critical_count: usize,
    pub warning_count: usize,
    pub available_ok_count: usize,
    pub at_risk_units: Vec<BloodUnitView>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RequestUrgency {
    Critical,
    Urgent,
    Planned,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RequestStatus {
    Created,
    Searching,
    NotificationSent,
    ResponseReceived,
    Confirmed,
    Fulfilled,
    Cancelled,
    Expired,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BloodRequest {
    pub id: Uuid,
    pub requester_user_id: Uuid,
    pub blood_group: BloodGroup,
    pub component_code: String,
    pub units_needed: u32,
    pub urgency: RequestUrgency,
    pub hospital_name: String,
    pub city: String,
    pub location_details: Option<String>,
    pub notes: Option<String>,
    pub status: RequestStatus,
    pub matching_bank_count: usize,
    pub matching_donor_count: usize,
    pub data_freshness_note: String,
    pub expires_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateBloodRequestPayload {
    pub blood_group: BloodGroup,
    pub component_code: String,
    pub units_needed: u32,
    pub urgency: RequestUrgency,
    pub hospital_name: String,
    pub city: String,
    pub location_details: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateRequestStatusPayload {
    pub status: RequestStatus,
    pub confirmation_note: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DonorDecision {
    Accepted,
    Declined,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DonorResponseRecord {
    pub id: Uuid,
    pub request_id: Uuid,
    pub donor_user_id: Uuid,
    pub decision: DonorDecision,
    pub location_sharing_granted: bool,
    pub message: Option<String>,
    pub responded_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DonorRespondPayload {
    pub decision: DonorDecision,
    pub grant_location_sharing: bool,
    pub approx_area: Option<String>,
    pub latitude: Option<f64>,
    pub longitude: Option<f64>,
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocationPermission {
    pub id: Uuid,
    pub request_id: Uuid,
    pub donor_user_id: Uuid,
    pub recipient_user_id: Uuid,
    pub active: bool,
    pub latitude: Option<f64>,
    pub longitude: Option<f64>,
    pub approx_area: Option<String>,
    pub granted_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
    pub revoked_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationRecord {
    pub id: Uuid,
    pub recipient_user_id: Uuid,
    pub category: String,
    pub severity: String,
    pub title: String,
    pub body: String,
    pub language: LanguageCode,
    pub related_entity_type: Option<String>,
    pub related_entity_id: Option<Uuid>,
    pub read_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FacilitySummary {
    pub user_id: Uuid,
    pub role: UserRole,
    pub organization_name: String,
    pub license_number: String,
    pub city: String,
    pub address: Option<String>,
    pub contact_phone: Option<String>,
    pub available_units_total: usize,
    pub last_updated_at: Option<DateTime<Utc>>,
    pub freshness: DataFreshness,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminVerificationDecision {
    pub approve: bool,
    pub note: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AgentCapability {
    Understand,
    Guide,
    Act,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentTurn {
    pub role: String,
    pub text: String,
    pub capability: Option<AgentCapability>,
    pub at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PendingAgentAction {
    pub token: String,
    pub tool_name: String,
    pub summary: String,
    pub payload_json: serde_json::Value,
    pub created_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationSession {
    pub id: Uuid,
    pub user_id: Uuid,
    pub language: LanguageCode,
    pub current_module: Option<String>,
    pub active_workflow: Option<String>,
    pub workflow_step: u32,
    pub pending_action: Option<PendingAgentAction>,
    pub recent_turns: Vec<AgentTurn>,
    pub updated_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentToolLog {
    pub id: Uuid,
    pub session_id: Uuid,
    pub actor_user_id: Uuid,
    pub capability: AgentCapability,
    pub tool_name: String,
    pub authorization_status: String,
    pub execution_outcome: String,
    pub summary: String,
    pub occurred_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssistantMessageRequest {
    pub message: String,
    pub language: Option<LanguageCode>,
    pub current_module: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssistantConfirmRequest {
    pub action_token: String,
    pub confirm: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AssistantResponse {
    pub session_id: Uuid,
    pub capability_used: AgentCapability,
    pub reply: String,
    pub language: LanguageCode,
    pub active_workflow: Option<String>,
    pub workflow_step: u32,
    pub sources: Vec<String>,
    pub pending_action: Option<PendingAgentAction>,
    pub safety_disclaimer: Option<String>,
    pub data: Option<serde_json::Value>,
}
