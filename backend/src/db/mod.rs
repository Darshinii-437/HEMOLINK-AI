pub mod memory;
pub mod persistence;

use axum::async_trait;
use uuid::Uuid;

use crate::error::AppError;
use crate::models::domain::{
    AgentToolLog, BloodGroup, BloodRequest, BloodUnit, ConversationSession, DonorProfile,
    DonorResponseRecord, InventoryTransaction, LocationPermission, NotificationRecord,
};
use crate::models::user::{AuditEvent, UserRecord};

/// Storage-agnostic repository contracts.
/// InMemoryStore runs locally in development; Oracle Cloud MySQL implements these traits in production.
#[async_trait]
pub trait UserRepository: Send + Sync {
    async fn find_by_id(&self, id: Uuid) -> Result<Option<UserRecord>, AppError>;
    async fn find_by_firebase_uid(&self, firebase_uid: &str) -> Result<Option<UserRecord>, AppError>;
    async fn upsert(&self, user: UserRecord) -> Result<UserRecord, AppError>;
    async fn list_all(&self) -> Result<Vec<UserRecord>, AppError>;
}

#[async_trait]
pub trait AuditRepository: Send + Sync {
    async fn append(&self, event: AuditEvent) -> Result<(), AppError>;
    async fn list_recent(&self, limit: usize) -> Result<Vec<AuditEvent>, AppError>;
}

#[async_trait]
pub trait DomainRepository: Send + Sync {
    // Donor profiles
    async fn get_donor_profile(&self, user_id: Uuid) -> Result<Option<DonorProfile>, AppError>;
    async fn upsert_donor_profile(&self, profile: DonorProfile) -> Result<DonorProfile, AppError>;
    async fn find_matching_donors(
        &self,
        blood_group: BloodGroup,
        city: &str,
    ) -> Result<Vec<DonorProfile>, AppError>;

    // Blood inventory & FEFO
    async fn add_blood_unit(&self, unit: BloodUnit, tx: InventoryTransaction)
        -> Result<BloodUnit, AppError>;
    async fn get_blood_unit(&self, unit_id: Uuid) -> Result<Option<BloodUnit>, AppError>;
    async fn update_blood_unit(
        &self,
        unit: BloodUnit,
        tx: InventoryTransaction,
    ) -> Result<BloodUnit, AppError>;
    async fn list_blood_units(
        &self,
        bank_user_id: Option<Uuid>,
        blood_group: Option<BloodGroup>,
        component_code: Option<&str>,
    ) -> Result<Vec<BloodUnit>, AppError>;
    async fn list_inventory_transactions(
        &self,
        bank_user_id: Option<Uuid>,
        limit: usize,
    ) -> Result<Vec<InventoryTransaction>, AppError>;

    // Emergency requests & donor responses
    async fn create_blood_request(&self, req: BloodRequest) -> Result<BloodRequest, AppError>;
    async fn get_blood_request(&self, id: Uuid) -> Result<Option<BloodRequest>, AppError>;
    async fn update_blood_request(&self, req: BloodRequest) -> Result<BloodRequest, AppError>;
    async fn list_blood_requests(&self) -> Result<Vec<BloodRequest>, AppError>;
    async fn upsert_donor_response(
        &self,
        resp: DonorResponseRecord,
    ) -> Result<DonorResponseRecord, AppError>;
    async fn list_donor_responses(
        &self,
        request_id: Option<Uuid>,
        donor_user_id: Option<Uuid>,
    ) -> Result<Vec<DonorResponseRecord>, AppError>;

    // Consent-based temporary location sharing
    async fn upsert_location_permission(
        &self,
        perm: LocationPermission,
    ) -> Result<LocationPermission, AppError>;
    async fn get_location_permission(
        &self,
        id: Uuid,
    ) -> Result<Option<LocationPermission>, AppError>;
    async fn list_location_permissions_for_request(
        &self,
        request_id: Uuid,
    ) -> Result<Vec<LocationPermission>, AppError>;
    async fn revoke_location_permissions_for_request(
        &self,
        request_id: Uuid,
    ) -> Result<usize, AppError>;

    // Notifications
    async fn create_notification(
        &self,
        notif: NotificationRecord,
    ) -> Result<NotificationRecord, AppError>;
    async fn list_notifications_for_user(
        &self,
        user_id: Uuid,
    ) -> Result<Vec<NotificationRecord>, AppError>;
    async fn mark_notification_read(
        &self,
        notif_id: Uuid,
        user_id: Uuid,
    ) -> Result<Option<NotificationRecord>, AppError>;

    // Unified AI conversation sessions & tool execution logs
    async fn get_or_create_session(
        &self,
        user_id: Uuid,
    ) -> Result<ConversationSession, AppError>;
    async fn save_session(
        &self,
        session: ConversationSession,
    ) -> Result<ConversationSession, AppError>;
    async fn append_agent_tool_log(&self, log: AgentToolLog) -> Result<(), AppError>;
    async fn list_agent_tool_logs(&self, limit: usize) -> Result<Vec<AgentToolLog>, AppError>;
}
