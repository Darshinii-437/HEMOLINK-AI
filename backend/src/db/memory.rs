use std::collections::HashMap;
use std::sync::Arc;

use axum::async_trait;
use chrono::Utc;
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::db::{AuditRepository, DomainRepository, UserRepository};
use crate::error::AppError;
use crate::models::domain::{
    AgentToolLog, AvailabilityStatus, BloodGroup, BloodRequest, BloodUnit, ConversationSession,
    DonorProfile, DonorResponseRecord, InventoryTransaction, LocationPermission,
    NotificationRecord,
};
use crate::models::user::{AuditEvent, LanguageCode, UserRecord};

#[derive(Default)]
struct StoreInner {
    users_by_uid: HashMap<String, UserRecord>,
    users_by_id: HashMap<Uuid, UserRecord>,
    audits: Vec<AuditEvent>,
    donors: HashMap<Uuid, DonorProfile>,
    units: HashMap<Uuid, BloodUnit>,
    inv_transactions: Vec<InventoryTransaction>,
    requests: HashMap<Uuid, BloodRequest>,
    donor_responses: Vec<DonorResponseRecord>,
    location_perms: HashMap<Uuid, LocationPermission>,
    notifications: Vec<NotificationRecord>,
    sessions_by_user: HashMap<Uuid, ConversationSession>,
    agent_logs: Vec<AgentToolLog>,
}

/// Thread-safe in-memory adapter storing ZERO fabricated inventory or donor records.
#[derive(Clone, Default)]
pub struct InMemoryStore {
    inner: Arc<RwLock<StoreInner>>,
}

impl InMemoryStore {
    pub fn new() -> Self {
        Self::default()
    }
}

#[async_trait]
impl UserRepository for InMemoryStore {
    async fn find_by_id(&self, id: Uuid) -> Result<Option<UserRecord>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard.users_by_id.get(&id).cloned())
    }

    async fn find_by_firebase_uid(&self, firebase_uid: &str) -> Result<Option<UserRecord>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard.users_by_uid.get(firebase_uid).cloned())
    }

    async fn upsert(&self, user: UserRecord) -> Result<UserRecord, AppError> {
        let mut guard = self.inner.write().await;
        guard
            .users_by_uid
            .insert(user.firebase_uid.clone(), user.clone());
        guard.users_by_id.insert(user.id, user.clone());
        Ok(user)
    }

    async fn list_all(&self) -> Result<Vec<UserRecord>, AppError> {
        let guard = self.inner.read().await;
        let mut list: Vec<UserRecord> = guard.users_by_id.values().cloned().collect();
        list.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        Ok(list)
    }
}

#[async_trait]
impl AuditRepository for InMemoryStore {
    async fn append(&self, event: AuditEvent) -> Result<(), AppError> {
        let mut guard = self.inner.write().await;
        guard.audits.push(event);
        Ok(())
    }

    async fn list_recent(&self, limit: usize) -> Result<Vec<AuditEvent>, AppError> {
        let guard = self.inner.read().await;
        let len = guard.audits.len();
        let start = len.saturating_sub(limit);
        Ok(guard.audits[start..].iter().rev().cloned().collect())
    }
}

#[async_trait]
impl DomainRepository for InMemoryStore {
    async fn get_donor_profile(&self, user_id: Uuid) -> Result<Option<DonorProfile>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard.donors.get(&user_id).cloned())
    }

    async fn upsert_donor_profile(&self, profile: DonorProfile) -> Result<DonorProfile, AppError> {
        let mut guard = self.inner.write().await;
        guard.donors.insert(profile.user_id, profile.clone());
        Ok(profile)
    }

    async fn find_matching_donors(
        &self,
        blood_group: BloodGroup,
        city: &str,
    ) -> Result<Vec<DonorProfile>, AppError> {
        let guard = self.inner.read().await;
        let city_norm = city.trim().to_ascii_lowercase();
        let matches = guard
            .donors
            .values()
            .filter(|d| {
                d.blood_group == blood_group
                    && d.availability_status == AvailabilityStatus::Available
                    && d.consent_emergency_alerts
                    && (city_norm.is_empty() || d.city.trim().to_ascii_lowercase() == city_norm)
            })
            .cloned()
            .collect();
        Ok(matches)
    }

    async fn add_blood_unit(
        &self,
        unit: BloodUnit,
        tx: InventoryTransaction,
    ) -> Result<BloodUnit, AppError> {
        let mut guard = self.inner.write().await;
        if guard
            .units
            .values()
            .any(|u| u.unit_code.eq_ignore_ascii_case(&unit.unit_code))
        {
            return Err(AppError::Conflict(format!(
                "Blood unit code '{}' already exists.",
                unit.unit_code
            )));
        }
        guard.units.insert(unit.id, unit.clone());
        guard.inv_transactions.push(tx);
        Ok(unit)
    }

    async fn get_blood_unit(&self, unit_id: Uuid) -> Result<Option<BloodUnit>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard.units.get(&unit_id).cloned())
    }

    async fn update_blood_unit(
        &self,
        unit: BloodUnit,
        tx: InventoryTransaction,
    ) -> Result<BloodUnit, AppError> {
        let mut guard = self.inner.write().await;
        guard.units.insert(unit.id, unit.clone());
        guard.inv_transactions.push(tx);
        Ok(unit)
    }

    async fn list_blood_units(
        &self,
        bank_user_id: Option<Uuid>,
        blood_group: Option<BloodGroup>,
        component_code: Option<&str>,
    ) -> Result<Vec<BloodUnit>, AppError> {
        let guard = self.inner.read().await;
        let mut units: Vec<BloodUnit> = guard
            .units
            .values()
            .filter(|u| {
                bank_user_id.map_or(true, |b| u.blood_bank_user_id == b)
                    && blood_group.map_or(true, |g| u.blood_group == g)
                    && component_code.map_or(true, |c| u.component_code == c)
            })
            .cloned()
            .collect();
        // FEFO sorting: First Expiry, First Out, tie-broken by oldest collection_date.
        units.sort_by(|a, b| {
            a.expiry_date
                .cmp(&b.expiry_date)
                .then_with(|| a.collection_date.cmp(&b.collection_date))
        });
        Ok(units)
    }

    async fn list_inventory_transactions(
        &self,
        bank_user_id: Option<Uuid>,
        limit: usize,
    ) -> Result<Vec<InventoryTransaction>, AppError> {
        let guard = self.inner.read().await;
        let mut list: Vec<InventoryTransaction> = guard
            .inv_transactions
            .iter()
            .filter(|tx| bank_user_id.map_or(true, |b| tx.blood_bank_user_id == b))
            .cloned()
            .collect();
        list.sort_by(|a, b| b.occurred_at.cmp(&a.occurred_at));
        list.truncate(limit);
        Ok(list)
    }

    async fn create_blood_request(&self, req: BloodRequest) -> Result<BloodRequest, AppError> {
        let mut guard = self.inner.write().await;
        guard.requests.insert(req.id, req.clone());
        Ok(req)
    }

    async fn get_blood_request(&self, id: Uuid) -> Result<Option<BloodRequest>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard.requests.get(&id).cloned())
    }

    async fn update_blood_request(&self, req: BloodRequest) -> Result<BloodRequest, AppError> {
        let mut guard = self.inner.write().await;
        guard.requests.insert(req.id, req.clone());
        Ok(req)
    }

    async fn list_blood_requests(&self) -> Result<Vec<BloodRequest>, AppError> {
        let guard = self.inner.read().await;
        let mut list: Vec<BloodRequest> = guard.requests.values().cloned().collect();
        list.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        Ok(list)
    }

    async fn upsert_donor_response(
        &self,
        resp: DonorResponseRecord,
    ) -> Result<DonorResponseRecord, AppError> {
        let mut guard = self.inner.write().await;
        guard
            .donor_responses
            .retain(|r| !(r.request_id == resp.request_id && r.donor_user_id == resp.donor_user_id));
        guard.donor_responses.push(resp.clone());
        Ok(resp)
    }

    async fn list_donor_responses(
        &self,
        request_id: Option<Uuid>,
        donor_user_id: Option<Uuid>,
    ) -> Result<Vec<DonorResponseRecord>, AppError> {
        let guard = self.inner.read().await;
        let mut list: Vec<DonorResponseRecord> = guard
            .donor_responses
            .iter()
            .filter(|r| {
                request_id.map_or(true, |id| r.request_id == id)
                    && donor_user_id.map_or(true, |d| r.donor_user_id == d)
            })
            .cloned()
            .collect();
        list.sort_by(|a, b| b.responded_at.cmp(&a.responded_at));
        Ok(list)
    }

    async fn upsert_location_permission(
        &self,
        perm: LocationPermission,
    ) -> Result<LocationPermission, AppError> {
        let mut guard = self.inner.write().await;
        guard.location_perms.insert(perm.id, perm.clone());
        Ok(perm)
    }

    async fn get_location_permission(
        &self,
        id: Uuid,
    ) -> Result<Option<LocationPermission>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard.location_perms.get(&id).cloned())
    }

    async fn list_location_permissions_for_request(
        &self,
        request_id: Uuid,
    ) -> Result<Vec<LocationPermission>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard
            .location_perms
            .values()
            .filter(|p| p.request_id == request_id)
            .cloned()
            .collect())
    }

    async fn revoke_location_permissions_for_request(
        &self,
        request_id: Uuid,
    ) -> Result<usize, AppError> {
        let mut guard = self.inner.write().await;
        let now = Utc::now();
        let mut count = 0usize;
        for perm in guard.location_perms.values_mut() {
            if perm.request_id == request_id && perm.active {
                perm.active = false;
                perm.revoked_at = Some(now);
                count += 1;
            }
        }
        Ok(count)
    }

    async fn create_notification(
        &self,
        notif: NotificationRecord,
    ) -> Result<NotificationRecord, AppError> {
        let mut guard = self.inner.write().await;
        guard.notifications.push(notif.clone());
        Ok(notif)
    }

    async fn list_notifications_for_user(
        &self,
        user_id: Uuid,
    ) -> Result<Vec<NotificationRecord>, AppError> {
        let guard = self.inner.read().await;
        let mut list: Vec<NotificationRecord> = guard
            .notifications
            .iter()
            .filter(|n| n.recipient_user_id == user_id)
            .cloned()
            .collect();
        list.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        Ok(list)
    }

    async fn mark_notification_read(
        &self,
        notif_id: Uuid,
        user_id: Uuid,
    ) -> Result<Option<NotificationRecord>, AppError> {
        let mut guard = self.inner.write().await;
        if let Some(notif) = guard
            .notifications
            .iter_mut()
            .find(|n| n.id == notif_id && n.recipient_user_id == user_id)
        {
            notif.read_at = Some(Utc::now());
            return Ok(Some(notif.clone()));
        }
        Ok(None)
    }

    async fn get_or_create_session(
        &self,
        user_id: Uuid,
    ) -> Result<ConversationSession, AppError> {
        let mut guard = self.inner.write().await;
        if let Some(existing) = guard.sessions_by_user.get(&user_id) {
            return Ok(existing.clone());
        }
        let now = Utc::now();
        let created = ConversationSession {
            id: Uuid::new_v4(),
            user_id,
            language: LanguageCode::En,
            current_module: None,
            active_workflow: None,
            workflow_step: 0,
            pending_action: None,
            recent_turns: Vec::new(),
            updated_at: now,
            created_at: now,
        };
        guard.sessions_by_user.insert(user_id, created.clone());
        Ok(created)
    }

    async fn save_session(
        &self,
        session: ConversationSession,
    ) -> Result<ConversationSession, AppError> {
        let mut guard = self.inner.write().await;
        guard.sessions_by_user.insert(session.user_id, session.clone());
        Ok(session)
    }

    async fn append_agent_tool_log(&self, log: AgentToolLog) -> Result<(), AppError> {
        let mut guard = self.inner.write().await;
        guard.agent_logs.push(log);
        Ok(())
    }

    async fn list_agent_tool_logs(&self, limit: usize) -> Result<Vec<AgentToolLog>, AppError> {
        let guard = self.inner.read().await;
        let len = guard.agent_logs.len();
        let start = len.saturating_sub(limit);
        Ok(guard.agent_logs[start..].iter().rev().cloned().collect())
    }
}
