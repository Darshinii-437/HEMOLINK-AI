use std::collections::HashMap;
use std::sync::Arc;

use axum::async_trait;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::db::persistence::PersistBackend;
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

#[derive(Default, Serialize, Deserialize)]
struct StoreSnapshot {
    #[serde(default)]
    users: Vec<UserRecord>,
    #[serde(default)]
    audits: Vec<AuditEvent>,
    #[serde(default)]
    donors: Vec<DonorProfile>,
    #[serde(default)]
    units: Vec<BloodUnit>,
    #[serde(default)]
    inv_transactions: Vec<InventoryTransaction>,
    #[serde(default)]
    requests: Vec<BloodRequest>,
    #[serde(default)]
    donor_responses: Vec<DonorResponseRecord>,
    #[serde(default)]
    location_perms: Vec<LocationPermission>,
    #[serde(default)]
    notifications: Vec<NotificationRecord>,
    #[serde(default)]
    sessions: Vec<ConversationSession>,
    #[serde(default)]
    agent_logs: Vec<AgentToolLog>,
}

impl StoreInner {
    fn to_snapshot(&self) -> StoreSnapshot {
        StoreSnapshot {
            users: self.users_by_id.values().cloned().collect(),
            audits: self.audits.clone(),
            donors: self.donors.values().cloned().collect(),
            units: self.units.values().cloned().collect(),
            inv_transactions: self.inv_transactions.clone(),
            requests: self.requests.values().cloned().collect(),
            donor_responses: self.donor_responses.clone(),
            location_perms: self.location_perms.values().cloned().collect(),
            notifications: self.notifications.clone(),
            sessions: self.sessions_by_user.values().cloned().collect(),
            agent_logs: self.agent_logs.clone(),
        }
    }

    fn apply_snapshot(&mut self, snap: StoreSnapshot) {
        for u in snap.users {
            self.users_by_uid.insert(u.firebase_uid.clone(), u.clone());
            self.users_by_id.insert(u.id, u);
        }
        self.audits = snap.audits;
        for d in snap.donors {
            self.donors.insert(d.user_id, d);
        }
        for unit in snap.units {
            self.units.insert(unit.id, unit);
        }
        self.inv_transactions = snap.inv_transactions;
        for req in snap.requests {
            self.requests.insert(req.id, req);
        }
        self.donor_responses = snap.donor_responses;
        for perm in snap.location_perms {
            self.location_perms.insert(perm.id, perm);
        }
        self.notifications = snap.notifications;
        for s in snap.sessions {
            self.sessions_by_user.insert(s.user_id, s);
        }
        self.agent_logs = snap.agent_logs;
    }

    fn serialize_bucket(&self, bucket: &str) -> Option<String> {
        match bucket {
            "users" => {
                let items: Vec<&UserRecord> = self.users_by_id.values().collect();
                serde_json::to_string(&items).ok()
            }
            "audits" => serde_json::to_string(&self.audits).ok(),
            "donors" => {
                let items: Vec<&DonorProfile> = self.donors.values().collect();
                serde_json::to_string(&items).ok()
            }
            "units" => {
                let items: Vec<&BloodUnit> = self.units.values().collect();
                serde_json::to_string(&items).ok()
            }
            "inv_transactions" => serde_json::to_string(&self.inv_transactions).ok(),
            "requests" => {
                let items: Vec<&BloodRequest> = self.requests.values().collect();
                serde_json::to_string(&items).ok()
            }
            "donor_responses" => serde_json::to_string(&self.donor_responses).ok(),
            "location_perms" => {
                let items: Vec<&LocationPermission> = self.location_perms.values().collect();
                serde_json::to_string(&items).ok()
            }
            "notifications" => serde_json::to_string(&self.notifications).ok(),
            "sessions" => {
                let items: Vec<&ConversationSession> = self.sessions_by_user.values().collect();
                serde_json::to_string(&items).ok()
            }
            "agent_logs" => serde_json::to_string(&self.agent_logs).ok(),
            _ => None,
        }
    }
}

/// Thread-safe store with optional write-through permanent persistence (Firestore or JSON snapshot file).
/// Starts empty with ZERO fabricated inventory or donor records.
#[derive(Clone, Default)]
pub struct InMemoryStore {
    inner: Arc<RwLock<StoreInner>>,
    persistence: Option<Arc<PersistBackend>>,
}

impl InMemoryStore {
    pub fn new() -> Self {
        Self::default()
    }

    pub async fn with_persistence(backend: Arc<PersistBackend>) -> Self {
        let mut inner = StoreInner::default();

        if backend.is_firestore() {
            if let Some(raw) = backend.load_firestore_bucket("users").await {
                if let Ok(items) = serde_json::from_str::<Vec<UserRecord>>(&raw) {
                    for u in items {
                        inner.users_by_uid.insert(u.firebase_uid.clone(), u.clone());
                        inner.users_by_id.insert(u.id, u);
                    }
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("audits").await {
                if let Ok(items) = serde_json::from_str::<Vec<AuditEvent>>(&raw) {
                    inner.audits = items;
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("donors").await {
                if let Ok(items) = serde_json::from_str::<Vec<DonorProfile>>(&raw) {
                    for d in items {
                        inner.donors.insert(d.user_id, d);
                    }
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("units").await {
                if let Ok(items) = serde_json::from_str::<Vec<BloodUnit>>(&raw) {
                    for u in items {
                        inner.units.insert(u.id, u);
                    }
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("inv_transactions").await {
                if let Ok(items) = serde_json::from_str::<Vec<InventoryTransaction>>(&raw) {
                    inner.inv_transactions = items;
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("requests").await {
                if let Ok(items) = serde_json::from_str::<Vec<BloodRequest>>(&raw) {
                    for r in items {
                        inner.requests.insert(r.id, r);
                    }
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("donor_responses").await {
                if let Ok(items) = serde_json::from_str::<Vec<DonorResponseRecord>>(&raw) {
                    inner.donor_responses = items;
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("location_perms").await {
                if let Ok(items) = serde_json::from_str::<Vec<LocationPermission>>(&raw) {
                    for p in items {
                        inner.location_perms.insert(p.id, p);
                    }
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("notifications").await {
                if let Ok(items) = serde_json::from_str::<Vec<NotificationRecord>>(&raw) {
                    inner.notifications = items;
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("sessions").await {
                if let Ok(items) = serde_json::from_str::<Vec<ConversationSession>>(&raw) {
                    for s in items {
                        inner.sessions_by_user.insert(s.user_id, s);
                    }
                }
            }
            if let Some(raw) = backend.load_firestore_bucket("agent_logs").await {
                if let Ok(items) = serde_json::from_str::<Vec<AgentToolLog>>(&raw) {
                    inner.agent_logs = items;
                }
            }
        } else if let Some(raw) = backend.load_file_snapshot() {
            if let Ok(snap) = serde_json::from_str::<StoreSnapshot>(&raw) {
                inner.apply_snapshot(snap);
            }
        }

        Self {
            inner: Arc::new(RwLock::new(inner)),
            persistence: Some(backend),
        }
    }

    async fn persist_buckets(&self, buckets: &[&'static str]) {
        let Some(ref backend) = self.persistence else {
            return;
        };

        if backend.is_firestore() {
            let payloads: Vec<(&'static str, String)> = {
                let guard = self.inner.read().await;
                buckets
                    .iter()
                    .filter_map(|b| guard.serialize_bucket(b).map(|json| (*b, json)))
                    .collect()
            };
            for (bucket, json) in payloads {
                backend.save_firestore_bucket(bucket, &json).await;
            }
        } else {
            let snapshot_json = {
                let guard = self.inner.read().await;
                serde_json::to_string(&guard.to_snapshot()).ok()
            };
            if let Some(json) = snapshot_json {
                backend.save_file_snapshot(json).await;
            }
        }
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
        {
            let mut guard = self.inner.write().await;
            guard
                .users_by_uid
                .insert(user.firebase_uid.clone(), user.clone());
            guard.users_by_id.insert(user.id, user.clone());
        }
        self.persist_buckets(&["users"]).await;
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
        {
            let mut guard = self.inner.write().await;
            guard.audits.push(event);
        }
        self.persist_buckets(&["audits"]).await;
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
        {
            let mut guard = self.inner.write().await;
            guard.donors.insert(profile.user_id, profile.clone());
        }
        self.persist_buckets(&["donors"]).await;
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
        {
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
        }
        self.persist_buckets(&["units", "inv_transactions"]).await;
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
        {
            let mut guard = self.inner.write().await;
            guard.units.insert(unit.id, unit.clone());
            guard.inv_transactions.push(tx);
        }
        self.persist_buckets(&["units", "inv_transactions"]).await;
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
        {
            let mut guard = self.inner.write().await;
            guard.requests.insert(req.id, req.clone());
        }
        self.persist_buckets(&["requests"]).await;
        Ok(req)
    }

    async fn get_blood_request(&self, id: Uuid) -> Result<Option<BloodRequest>, AppError> {
        let guard = self.inner.read().await;
        Ok(guard.requests.get(&id).cloned())
    }

    async fn update_blood_request(&self, req: BloodRequest) -> Result<BloodRequest, AppError> {
        {
            let mut guard = self.inner.write().await;
            guard.requests.insert(req.id, req.clone());
        }
        self.persist_buckets(&["requests"]).await;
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
        {
            let mut guard = self.inner.write().await;
            guard.donor_responses.retain(|r| {
                !(r.request_id == resp.request_id && r.donor_user_id == resp.donor_user_id)
            });
            guard.donor_responses.push(resp.clone());
        }
        self.persist_buckets(&["donor_responses"]).await;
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
        {
            let mut guard = self.inner.write().await;
            guard.location_perms.insert(perm.id, perm.clone());
        }
        self.persist_buckets(&["location_perms"]).await;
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
        let count = {
            let mut guard = self.inner.write().await;
            let now = Utc::now();
            let mut c = 0usize;
            for perm in guard.location_perms.values_mut() {
                if perm.request_id == request_id && perm.active {
                    perm.active = false;
                    perm.revoked_at = Some(now);
                    c += 1;
                }
            }
            c
        };
        if count > 0 {
            self.persist_buckets(&["location_perms"]).await;
        }
        Ok(count)
    }

    async fn create_notification(
        &self,
        notif: NotificationRecord,
    ) -> Result<NotificationRecord, AppError> {
        {
            let mut guard = self.inner.write().await;
            guard.notifications.push(notif.clone());
        }
        self.persist_buckets(&["notifications"]).await;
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
        let updated = {
            let mut guard = self.inner.write().await;
            guard
                .notifications
                .iter_mut()
                .find(|n| n.id == notif_id && n.recipient_user_id == user_id)
                .map(|notif| {
                    notif.read_at = Some(Utc::now());
                    notif.clone()
                })
        };
        if updated.is_some() {
            self.persist_buckets(&["notifications"]).await;
        }
        Ok(updated)
    }

    async fn get_or_create_session(
        &self,
        user_id: Uuid,
    ) -> Result<ConversationSession, AppError> {
        let (session, created_new) = {
            let mut guard = self.inner.write().await;
            if let Some(existing) = guard.sessions_by_user.get(&user_id) {
                (existing.clone(), false)
            } else {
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
                (created, true)
            }
        };
        if created_new {
            self.persist_buckets(&["sessions"]).await;
        }
        Ok(session)
    }

    async fn save_session(
        &self,
        session: ConversationSession,
    ) -> Result<ConversationSession, AppError> {
        {
            let mut guard = self.inner.write().await;
            guard.sessions_by_user.insert(session.user_id, session.clone());
        }
        self.persist_buckets(&["sessions"]).await;
        Ok(session)
    }

    async fn append_agent_tool_log(&self, log: AgentToolLog) -> Result<(), AppError> {
        {
            let mut guard = self.inner.write().await;
            guard.agent_logs.push(log);
        }
        self.persist_buckets(&["agent_logs"]).await;
        Ok(())
    }

    async fn list_agent_tool_logs(&self, limit: usize) -> Result<Vec<AgentToolLog>, AppError> {
        let guard = self.inner.read().await;
        let len = guard.agent_logs.len();
        let start = len.saturating_sub(limit);
        Ok(guard.agent_logs[start..].iter().rev().cloned().collect())
    }
}
