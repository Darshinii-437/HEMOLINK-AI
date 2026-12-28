use axum::extract::{Query, State};
use axum::Json;
use chrono::Utc;
use serde::Deserialize;

use crate::error::AppError;
use crate::models::domain::{compute_freshness, DataFreshness, FacilitySummary, UnitStatus};
use crate::models::user::{AccountStatus, UserRole};
use crate::state::AppState;

#[derive(Debug, Deserialize)]
pub struct FacilityQuery {
    pub city: Option<String>,
}

/// Lists ONLY verified active hospitals and blood banks with real stock counts and freshness.
pub async fn list_verified_facilities(
    State(state): State<AppState>,
    Query(query): Query<FacilityQuery>,
) -> Result<Json<Vec<FacilitySummary>>, AppError> {
    let city_filter = query
        .city
        .as_deref()
        .map(|s| s.trim().to_ascii_lowercase())
        .filter(|s| !s.is_empty());

    let now = Utc::now();
    let users = state.users.list_all().await?;
    let all_units = state.domain.list_blood_units(None, None, None).await?;

    let mut result = Vec::new();
    for u in users {
        if u.account_status != AccountStatus::Active {
            continue;
        }
        let Some(role) = u.verified_role else {
            continue;
        };
        if !matches!(role, UserRole::Hospital | UserRole::BloodBank) {
            continue;
        }
        let Some(org) = u.organization else {
            continue;
        };
        if let Some(ref cf) = city_filter {
            if !org.city.to_ascii_lowercase().contains(cf) {
                continue;
            }
        }

        let bank_units: Vec<_> = all_units
            .iter()
            .filter(|unit| unit.blood_bank_user_id == u.id && unit.status == UnitStatus::Available)
            .collect();
        let last_updated_at = bank_units.iter().map(|unit| unit.updated_at).max();
        let freshness = last_updated_at
            .map(|ts| compute_freshness(ts, now))
            .unwrap_or(DataFreshness::Stale);

        result.push(FacilitySummary {
            user_id: u.id,
            role,
            organization_name: org.organization_name,
            license_number: org.license_number,
            city: org.city,
            address: org.address,
            contact_phone: u.phone,
            available_units_total: bank_units.len(),
            last_updated_at,
            freshness,
        });
    }

    Ok(Json(result))
}
