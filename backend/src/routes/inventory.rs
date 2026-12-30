use axum::extract::{Path, Query, State};
use axum::Json;
use chrono::{Duration, Utc};
use serde::Deserialize;
use uuid::Uuid;

use crate::auth::middleware::{ensure_verified_role, AuthenticatedUser};
use crate::error::AppError;
use crate::jobs::expiry_monitor::run_expiry_sweep;
use crate::models::domain::{
    compute_expiry_risk, compute_freshness, default_component_rules, BloodComponentRule,
    BloodGroup, BloodUnit, BloodUnitView, CreateBloodUnitRequest, ExpiryReport, ExpiryRisk,
    InventoryTransaction, UnitStatus, UpdateUnitStatusRequest,
};
use crate::models::user::UserRole;
use crate::state::AppState;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InventoryFilter {
    pub blood_group: Option<String>,
    pub component_code: Option<String>,
}

pub async fn list_component_rules() -> Json<Vec<BloodComponentRule>> {
    Json(default_component_rules())
}

pub async fn list_units_fefo(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Query(filter): Query<InventoryFilter>,
) -> Result<Json<Vec<BloodUnitView>>, AppError> {
    let group = filter
        .blood_group
        .as_deref()
        .and_then(BloodGroup::parse_loose);
    let comp = filter
        .component_code
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    // Blood banks manage their own units; hospitals & admins can view all verified banks.
    let bank_filter = if user.verified_role == Some(UserRole::BloodBank) {
        Some(user.id)
    } else {
        None
    };

    let now = Utc::now();
    let today = now.date_naive();
    let units = state
        .domain
        .list_blood_units(bank_filter, group, comp)
        .await?;

    let views = units
        .into_iter()
        .map(|u| {
            let days_until_expiry = (u.expiry_date - today).num_days();
            let expiry_risk = compute_expiry_risk(u.expiry_date, &u.component_code, today);
            let freshness = compute_freshness(u.updated_at, now);
            BloodUnitView {
                unit: u,
                days_until_expiry,
                expiry_risk,
                freshness,
            }
        })
        .collect();

    Ok(Json(views))
}

pub async fn create_unit(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Json(payload): Json<CreateBloodUnitRequest>,
) -> Result<Json<BloodUnitView>, AppError> {
    ensure_verified_role(&user, &[UserRole::BloodBank, UserRole::Admin])?;

    let code = payload.unit_code.trim();
    if code.len() < 3 || code.len() > 64 {
        return Err(AppError::BadRequest(
            "Unit code must be between 3 and 64 characters.".to_string(),
        ));
    }

    let rules = default_component_rules();
    let rule = rules
        .iter()
        .find(|r| r.code == payload.component_code.trim())
        .ok_or_else(|| AppError::BadRequest("Unsupported blood component code.".to_string()))?;

    let expiry_date = payload
        .expiry_date
        .unwrap_or_else(|| payload.collection_date + Duration::days(rule.standard_shelf_life_days as i64));

    if expiry_date < payload.collection_date {
        return Err(AppError::BadRequest(
            "Expiry date cannot be earlier than collection date.".to_string(),
        ));
    }

    let now = Utc::now();
    let org_name = user
        .organization
        .as_ref()
        .map(|o| o.organization_name.clone())
        .unwrap_or_else(|| user.display_name.clone());
    let city = user
        .organization
        .as_ref()
        .map(|o| o.city.clone())
        .unwrap_or_else(|| "Unspecified".to_string());

    let unit = BloodUnit {
        id: Uuid::new_v4(),
        blood_bank_user_id: user.id,
        blood_bank_name: org_name,
        city,
        unit_code: code.to_string(),
        blood_group: payload.blood_group,
        component_code: rule.code.clone(),
        collection_date: payload.collection_date,
        expiry_date,
        status: UnitStatus::Available,
        notes: payload
            .notes
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty()),
        created_at: now,
        updated_at: now,
    };

    let tx = InventoryTransaction {
        id: Uuid::new_v4(),
        unit_id: unit.id,
        blood_bank_user_id: user.id,
        actor_user_id: Some(user.id),
        action: "stock_added".to_string(),
        previous_status: None,
        new_status: UnitStatus::Available,
        reason: Some("Initial unit registration".to_string()),
        occurred_at: now,
    };

    let saved = state.domain.add_blood_unit(unit, tx).await?;
    let today = now.date_naive();
    let days_until_expiry = (saved.expiry_date - today).num_days();
    let expiry_risk = compute_expiry_risk(saved.expiry_date, &saved.component_code, today);

    // Immediately alert blood bank & active hospitals when added units are expiring/expired (or notify restock).
    if matches!(
        expiry_risk,
        ExpiryRisk::Expired | ExpiryRisk::Critical | ExpiryRisk::Warning
    ) {
        let severity = match expiry_risk {
            ExpiryRisk::Expired | ExpiryRisk::Critical => "critical",
            _ => "warning",
        };
        let title = if expiry_risk == ExpiryRisk::Expired {
            format!("Unit {} is already expired", saved.unit_code)
        } else {
            format!("FEFO expiry alert: {}", saved.unit_code)
        };
        let body = format!(
            "{} ({}) at {} expires on {} ({} day(s)). Review immediately under facility FEFO SOP.",
            saved.blood_group.as_str(),
            saved.component_code,
            saved.blood_bank_name,
            saved.expiry_date,
            days_until_expiry
        );
        let mut recipients = vec![user.id];
        if matches!(expiry_risk, ExpiryRisk::Expired | ExpiryRisk::Critical) {
            for acct in state.users.list_all().await? {
                if acct.account_status == crate::models::user::AccountStatus::Active
                    && matches!(acct.verified_role, Some(UserRole::Hospital | UserRole::BloodBank))
                    && !recipients.contains(&acct.id)
                {
                    recipients.push(acct.id);
                }
            }
        }
        for rid in recipients {
            state
                .domain
                .create_notification(crate::models::domain::NotificationRecord {
                    id: Uuid::new_v4(),
                    recipient_user_id: rid,
                    category: "expiry_alert".to_string(),
                    severity: severity.to_string(),
                    title: title.clone(),
                    body: body.clone(),
                    language: crate::models::user::LanguageCode::En,
                    related_entity_type: Some("blood_unit".to_string()),
                    related_entity_id: Some(saved.id),
                    read_at: None,
                    created_at: now,
                })
                .await?;
        }
    } else {
        for acct in state.users.list_all().await? {
            if acct.account_status == crate::models::user::AccountStatus::Active
                && acct.verified_role == Some(UserRole::Hospital)
            {
                state
                    .domain
                    .create_notification(crate::models::domain::NotificationRecord {
                        id: Uuid::new_v4(),
                        recipient_user_id: acct.id,
                        category: "inventory_update".to_string(),
                        severity: "info".to_string(),
                        title: format!("New {} stock added", saved.blood_group.as_str()),
                        body: format!(
                            "{} added unit {} ({}, expires {}).",
                            saved.blood_bank_name,
                            saved.unit_code,
                            saved.component_code,
                            saved.expiry_date
                        ),
                        language: acct.preferred_language,
                        related_entity_type: Some("blood_unit".to_string()),
                        related_entity_id: Some(saved.id),
                        read_at: None,
                        created_at: now,
                    })
                    .await?;
            }
        }
    }

    Ok(Json(BloodUnitView {
        days_until_expiry,
        expiry_risk,
        freshness: compute_freshness(saved.updated_at, now),
        unit: saved,
    }))
}

pub async fn update_unit_status(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Path(unit_id): Path<Uuid>,
    Json(payload): Json<UpdateUnitStatusRequest>,
) -> Result<Json<BloodUnitView>, AppError> {
    ensure_verified_role(&user, &[UserRole::BloodBank, UserRole::Admin])?;

    let mut unit = state
        .domain
        .get_blood_unit(unit_id)
        .await?
        .ok_or_else(|| AppError::NotFound("Blood unit not found.".to_string()))?;

    if user.verified_role != Some(UserRole::Admin) && unit.blood_bank_user_id != user.id {
        return Err(AppError::forbidden(
            "insufficient_role",
            "You can only update inventory belonging to your verified blood bank.",
        ));
    }

    // Safety invariant: expired units can never be issued or returned to available stock.
    if unit.status == UnitStatus::Expired
        && matches!(payload.status, UnitStatus::Available | UnitStatus::Issued | UnitStatus::Reserved)
    {
        return Err(AppError::BadRequest(
            "Expired units cannot be released back into available or issued stock.".to_string(),
        ));
    }

    let now = Utc::now();
    let prev = unit.status;
    unit.status = payload.status;
    unit.updated_at = now;

    let action = match payload.status {
        UnitStatus::Available => "released",
        UnitStatus::Reserved => "reserved",
        UnitStatus::Issued => "issued",
        UnitStatus::Expired => "marked_expired",
        UnitStatus::Discarded => "discarded",
    };

    let tx = InventoryTransaction {
        id: Uuid::new_v4(),
        unit_id: unit.id,
        blood_bank_user_id: unit.blood_bank_user_id,
        actor_user_id: Some(user.id),
        action: action.to_string(),
        previous_status: Some(prev),
        new_status: payload.status,
        reason: payload.reason,
        occurred_at: now,
    };

    let saved = state.domain.update_blood_unit(unit, tx).await?;
    if matches!(saved.status, UnitStatus::Expired | UnitStatus::Discarded) {
        let label = if saved.status == UnitStatus::Expired {
            "expired"
        } else {
            "discarded"
        };
        for acct in state.users.list_all().await? {
            if acct.account_status == crate::models::user::AccountStatus::Active
                && (acct.id == saved.blood_bank_user_id
                    || acct.verified_role == Some(UserRole::Hospital))
            {
                state
                    .domain
                    .create_notification(crate::models::domain::NotificationRecord {
                        id: Uuid::new_v4(),
                        recipient_user_id: acct.id,
                        category: "expiry_alert".to_string(),
                        severity: if saved.status == UnitStatus::Expired {
                            "critical".to_string()
                        } else {
                            "warning".to_string()
                        },
                        title: format!("Unit {} marked {label}", saved.unit_code),
                        body: format!(
                            "{} ({}) at {} was marked {label}.",
                            saved.blood_group.as_str(),
                            saved.component_code,
                            saved.blood_bank_name
                        ),
                        language: acct.preferred_language,
                        related_entity_type: Some("blood_unit".to_string()),
                        related_entity_id: Some(saved.id),
                        read_at: None,
                        created_at: now,
                    })
                    .await?;
            }
        }
    }
    let today = now.date_naive();
    Ok(Json(BloodUnitView {
        days_until_expiry: (saved.expiry_date - today).num_days(),
        expiry_risk: compute_expiry_risk(saved.expiry_date, &saved.component_code, today),
        freshness: compute_freshness(saved.updated_at, now),
        unit: saved,
    }))
}

pub async fn get_expiry_report(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<ExpiryReport>, AppError> {
    ensure_verified_role(
        &user,
        &[UserRole::BloodBank, UserRole::Hospital, UserRole::Admin],
    )?;

    let bank_filter = if user.verified_role == Some(UserRole::BloodBank) {
        Some(user.id)
    } else {
        None
    };

    let now = Utc::now();
    let today = now.date_naive();
    let units = state
        .domain
        .list_blood_units(bank_filter, None, None)
        .await?;

    let mut expired_count = 0usize;
    let mut critical_count = 0usize;
    let mut warning_count = 0usize;
    let mut available_ok_count = 0usize;
    let mut at_risk_units = Vec::new();

    for u in units {
        if u.status == UnitStatus::Issued || u.status == UnitStatus::Discarded {
            continue;
        }
        let risk = compute_expiry_risk(u.expiry_date, &u.component_code, today);
        let view = BloodUnitView {
            days_until_expiry: (u.expiry_date - today).num_days(),
            expiry_risk: risk,
            freshness: compute_freshness(u.updated_at, now),
            unit: u,
        };
        match risk {
            ExpiryRisk::Expired => {
                expired_count += 1;
                at_risk_units.push(view);
            }
            ExpiryRisk::Critical => {
                critical_count += 1;
                at_risk_units.push(view);
            }
            ExpiryRisk::Warning => {
                warning_count += 1;
                at_risk_units.push(view);
            }
            ExpiryRisk::Ok => {
                available_ok_count += 1;
            }
        }
    }

    Ok(Json(ExpiryReport {
        generated_at: now,
        expired_count,
        critical_count,
        warning_count,
        available_ok_count,
        at_risk_units,
    }))
}

pub async fn trigger_expiry_sweep(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<serde_json::Value>, AppError> {
    ensure_verified_role(&user, &[UserRole::BloodBank, UserRole::Admin])?;
    let (marked_expired, alerts_sent) = run_expiry_sweep(&state).await?;
    Ok(Json(serde_json::json!({
        "markedExpired": marked_expired,
        "alertsSent": alerts_sent
    })))
}

pub async fn list_transactions(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<Vec<InventoryTransaction>>, AppError> {
    ensure_verified_role(&user, &[UserRole::BloodBank, UserRole::Admin])?;
    let bank_filter = if user.verified_role == Some(UserRole::BloodBank) {
        Some(user.id)
    } else {
        None
    };
    let txs = state
        .domain
        .list_inventory_transactions(bank_filter, 50)
        .await?;
    Ok(Json(txs))
}
