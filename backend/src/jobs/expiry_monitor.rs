use std::time::Duration;

use chrono::Utc;
use tracing::info;
use uuid::Uuid;

use crate::error::AppError;
use crate::models::domain::{
    compute_expiry_risk, ExpiryRisk, InventoryTransaction, NotificationRecord, UnitStatus,
};
use crate::models::user::LanguageCode;
use crate::state::AppState;

/// Runs a single expiry monitoring sweep:
/// - Transitions overdue `available` units to `expired` with an immutable transaction record.
/// - Sends critical/warning expiry notifications to the owning blood bank personnel.
/// Never authorizes blood usage or overrides clinical blood-bank SOP.
pub async fn run_expiry_sweep(state: &AppState) -> Result<(usize, usize), AppError> {
    let now = Utc::now();
    let today = now.date_naive();
    let units = state.domain.list_blood_units(None, None, None).await?;

    let mut marked_expired = 0usize;
    let mut alerts_sent = 0usize;

    for mut unit in units {
        if unit.status != UnitStatus::Available && unit.status != UnitStatus::Reserved {
            continue;
        }
        let risk = compute_expiry_risk(unit.expiry_date, &unit.component_code, today);

        match risk {
            ExpiryRisk::Expired if unit.status == UnitStatus::Available => {
                let prev = unit.status;
                unit.status = UnitStatus::Expired;
                unit.updated_at = now;
                let tx = InventoryTransaction {
                    id: Uuid::new_v4(),
                    unit_id: unit.id,
                    blood_bank_user_id: unit.blood_bank_user_id,
                    actor_user_id: None,
                    action: "marked_expired".to_string(),
                    previous_status: Some(prev),
                    new_status: UnitStatus::Expired,
                    reason: Some("Automated expiry monitor sweep past label expiry date".to_string()),
                    occurred_at: now,
                };
                let owner = unit.blood_bank_user_id;
                let code = unit.unit_code.clone();
                let group = unit.blood_group.as_str().to_string();
                let unit_id = unit.id;
                state.domain.update_blood_unit(unit, tx).await?;
                let mut recipients = vec![owner];
                if let Ok(all_users) = state.users.list_all().await {
                    for acct in all_users {
                        if acct.account_status == crate::models::user::AccountStatus::Active
                            && acct.verified_role == Some(crate::models::user::UserRole::Hospital)
                            && !recipients.contains(&acct.id)
                        {
                            recipients.push(acct.id);
                        }
                    }
                }
                for rid in recipients {
                    state
                        .domain
                        .create_notification(NotificationRecord {
                            id: Uuid::new_v4(),
                            recipient_user_id: rid,
                            category: "expiry_alert".to_string(),
                            severity: "critical".to_string(),
                            title: format!("Unit {code} expired"),
                            body: format!(
                                "{group} unit {code} passed its expiry date and was moved to Expired for mandatory stock review."
                            ),
                            language: LanguageCode::En,
                            related_entity_type: Some("blood_unit".to_string()),
                            related_entity_id: Some(unit_id),
                            read_at: None,
                            created_at: now,
                        })
                        .await?;
                    alerts_sent += 1;
                }
                marked_expired += 1;
            }
            ExpiryRisk::Critical | ExpiryRisk::Warning => {
                let existing = state
                    .domain
                    .list_notifications_for_user(unit.blood_bank_user_id)
                    .await?;
                let already_alerted_today = existing.iter().any(|n| {
                    n.category == "expiry_alert"
                        && n.related_entity_id == Some(unit.id)
                        && n.created_at.date_naive() == today
                });
                if !already_alerted_today {
                    let sev = if risk == ExpiryRisk::Critical {
                        "critical"
                    } else {
                        "warning"
                    };
                    let days_left = (unit.expiry_date - today).num_days();
                    state
                        .domain
                        .create_notification(NotificationRecord {
                            id: Uuid::new_v4(),
                            recipient_user_id: unit.blood_bank_user_id,
                            category: "expiry_alert".to_string(),
                            severity: sev.to_string(),
                            title: format!("FEFO expiry alert: {}", unit.unit_code),
                            body: format!(
                                "{} ({}) unit {} expires in {} day(s). Review stock under facility FEFO SOP.",
                                unit.blood_group.as_str(),
                                unit.component_code,
                                unit.unit_code,
                                days_left
                            ),
                            language: LanguageCode::En,
                            related_entity_type: Some("blood_unit".to_string()),
                            related_entity_id: Some(unit.id),
                            read_at: None,
                            created_at: now,
                        })
                        .await?;
                    alerts_sent += 1;
                }
            }
            _ => {}
        }
    }

    Ok((marked_expired, alerts_sent))
}

/// Spawns periodic background expiry monitoring (default every 15 minutes).
pub fn spawn_expiry_monitor(state: AppState, interval_secs: u64) {
    tokio::spawn(async move {
        let mut ticker = tokio::time::interval(Duration::from_secs(interval_secs.max(60)));
        loop {
            ticker.tick().await;
            if let Ok((expired, alerts)) = run_expiry_sweep(&state).await {
                if expired > 0 || alerts > 0 {
                    info!(expired, alerts, "Expiry monitoring sweep completed");
                }
            }
        }
    });
}
