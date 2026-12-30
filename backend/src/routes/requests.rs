use axum::extract::{Path, State};
use axum::Json;
use chrono::{Duration, Utc};
use uuid::Uuid;

use crate::auth::middleware::{ensure_verified_role, AuthenticatedUser};
use crate::error::AppError;
use crate::models::domain::{
    compute_freshness, BloodRequest, CreateBloodRequestPayload, DataFreshness, DonorDecision,
    DonorRespondPayload, DonorResponseRecord, LocationPermission, NotificationRecord,
    RequestStatus, UnitStatus, UpdateRequestStatusPayload,
};
use crate::models::user::{LanguageCode, UserRole};
use crate::state::AppState;

pub async fn create_request(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Json(payload): Json<CreateBloodRequestPayload>,
) -> Result<Json<BloodRequest>, AppError> {
    ensure_verified_role(
        &user,
        &[
            UserRole::Patient,
            UserRole::Hospital,
            UserRole::BloodBank,
            UserRole::Admin,
        ],
    )?;

    if payload.units_needed == 0 || payload.units_needed > 20 {
        return Err(AppError::BadRequest(
            "Units needed must be between 1 and 20.".to_string(),
        ));
    }
    let hospital_name = payload.hospital_name.trim();
    let city = payload.city.trim();
    if hospital_name.len() < 2 || city.len() < 2 {
        return Err(AppError::BadRequest(
            "Hospital name and city are required.".to_string(),
        ));
    }

    let now = Utc::now();
    let units = state
        .domain
        .list_blood_units(None, Some(payload.blood_group), Some(&payload.component_code))
        .await?
        .into_iter()
        .filter(|u| u.status == UnitStatus::Available)
        .collect::<Vec<_>>();
    let live_units = units
        .iter()
        .filter(|u| compute_freshness(u.updated_at, now) == DataFreshness::Live)
        .count();

    let matching_donors = state
        .domain
        .find_matching_donors(payload.blood_group, city)
        .await?;

    let mut bank_ids = std::collections::HashSet::new();
    for u in &units {
        bank_ids.insert(u.blood_bank_user_id);
    }

    let status = if !matching_donors.is_empty() {
        RequestStatus::NotificationSent
    } else if !bank_ids.is_empty() {
        RequestStatus::Searching
    } else {
        RequestStatus::Created
    };

    let req = BloodRequest {
        id: Uuid::new_v4(),
        requester_user_id: user.id,
        blood_group: payload.blood_group,
        component_code: payload.component_code.trim().to_string(),
        units_needed: payload.units_needed,
        urgency: payload.urgency,
        hospital_name: hospital_name.to_string(),
        city: city.to_string(),
        location_details: payload
            .location_details
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty()),
        notes: payload
            .notes
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty()),
        status,
        matching_bank_count: bank_ids.len(),
        matching_donor_count: matching_donors.len(),
        data_freshness_note: format!(
            "{} available unit(s) ({} live <=15m), {} consented donor(s)",
            units.len(),
            live_units,
            matching_donors.len()
        ),
        expires_at: now + Duration::hours(24),
        created_at: now,
        updated_at: now,
    };

    let saved = state.domain.create_blood_request(req).await?;

    // Notify ONLY voluntarily available donors who explicitly granted emergency alert consent.
    let mut notified_ids = std::collections::HashSet::new();
    for donor in matching_donors {
        notified_ids.insert(donor.user_id);
        state
            .domain
            .create_notification(NotificationRecord {
                id: Uuid::new_v4(),
                recipient_user_id: donor.user_id,
                category: "emergency_request".to_string(),
                severity: "critical".to_string(),
                title: format!(
                    "Voluntary {} request in {}",
                    saved.blood_group.as_str(),
                    saved.city
                ),
                body: format!(
                    "{} needs {} unit(s) of {}. Open Emergency Requests to voluntarily accept or decline.",
                    saved.hospital_name, saved.units_needed, saved.component_code
                ),
                language: LanguageCode::En,
                related_entity_type: Some("blood_request".to_string()),
                related_entity_id: Some(saved.id),
                read_at: None,
                created_at: now,
            })
            .await?;
    }

    // Notify active Hospitals & Blood Banks of every new emergency request (excluding creator).
    let req_severity = if matches!(saved.urgency, crate::models::domain::RequestUrgency::Critical) {
        "critical"
    } else {
        "warning"
    };
    let loc_text = saved
        .location_details
        .as_deref()
        .map(|l| format!(" · Ward/Location: {l}"))
        .unwrap_or_default();
    for acct in state.users.list_all().await? {
        let is_facility = acct.account_status == crate::models::user::AccountStatus::Active
            && matches!(acct.verified_role, Some(UserRole::Hospital | UserRole::BloodBank));
        if is_facility && acct.id != user.id && notified_ids.insert(acct.id) {
            state
                .domain
                .create_notification(NotificationRecord {
                    id: Uuid::new_v4(),
                    recipient_user_id: acct.id,
                    category: "emergency_request".to_string(),
                    severity: req_severity.to_string(),
                    title: format!(
                        "New {:?} {} request ({} unit{})",
                        saved.urgency,
                        saved.blood_group.as_str(),
                        saved.units_needed,
                        if saved.units_needed == 1 { "" } else { "s" }
                    ),
                    body: format!(
                        "Requested for {}, {} ({}){}. Check Emergency Requests to coordinate stock or donors.",
                        saved.hospital_name, saved.city, saved.component_code, loc_text
                    ),
                    language: acct.preferred_language,
                    related_entity_type: Some("blood_request".to_string()),
                    related_entity_id: Some(saved.id),
                    read_at: None,
                    created_at: now,
                })
                .await?;
        }
    }

    Ok(Json(saved))
}

pub async fn list_requests(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
) -> Result<Json<Vec<BloodRequest>>, AppError> {
    let all = state.domain.list_blood_requests().await?;
    let donor_profile = state.domain.get_donor_profile(user.id).await?;

    let filtered = match user.verified_role {
        Some(UserRole::Admin | UserRole::Hospital | UserRole::BloodBank) => all,
        Some(UserRole::Patient) => all
            .into_iter()
            .filter(|r| r.requester_user_id == user.id)
            .collect(),
        Some(UserRole::Donor) => {
            // Donors can see all open emergency requests (zero patient PII exposed)
            // plus any requests they created, prioritized by blood-group & city match.
            let mut visible: Vec<BloodRequest> = all
                .into_iter()
                .filter(|r| {
                    r.requester_user_id == user.id
                        || !matches!(
                            r.status,
                            RequestStatus::Cancelled | RequestStatus::Expired
                        )
                })
                .collect();
            if let Some(dp) = donor_profile {
                let dp_city = dp.city.trim().to_ascii_lowercase();
                visible.sort_by_key(|r| {
                    let group_match = r.blood_group == dp.blood_group;
                    let city_match = r.city.trim().to_ascii_lowercase() == dp_city;
                    let rank = match (group_match, city_match) {
                        (true, true) => 0,
                        (true, false) => 1,
                        (false, true) => 2,
                        (false, false) => 3,
                    };
                    (rank, std::cmp::Reverse(r.created_at))
                });
            }
            visible
        }
        None => Vec::new(),
    };

    Ok(Json(filtered))
}

pub async fn update_request_status(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Path(request_id): Path<Uuid>,
    Json(payload): Json<UpdateRequestStatusPayload>,
) -> Result<Json<BloodRequest>, AppError> {
    let mut req = state
        .domain
        .get_blood_request(request_id)
        .await?
        .ok_or_else(|| AppError::NotFound("Blood request not found.".to_string()))?;

    let is_owner = req.requester_user_id == user.id;
    let is_privileged = matches!(
        user.verified_role,
        Some(UserRole::Admin | UserRole::Hospital | UserRole::BloodBank)
    );
    if !is_owner && !is_privileged {
        return Err(AppError::forbidden(
            "insufficient_role",
            "Only the requester or an authorized facility/admin can update this request.",
        ));
    }

    // Never allow marking a request fulfilled without confirmation note.
    if payload.status == RequestStatus::Fulfilled
        && payload
            .confirmation_note
            .as_deref()
            .unwrap_or("")
            .trim()
            .is_empty()
    {
        return Err(AppError::BadRequest(
            "Confirmation note is required before marking a blood request as fulfilled."
                .to_string(),
        ));
    }

    req.status = payload.status;
    req.updated_at = Utc::now();
    let saved = state.domain.update_blood_request(req).await?;

    // Automatically stop temporary donor location sharing when request closes.
    if matches!(
        saved.status,
        RequestStatus::Fulfilled | RequestStatus::Cancelled | RequestStatus::Expired
    ) {
        let _ = state
            .domain
            .revoke_location_permissions_for_request(saved.id)
            .await?;
    }

    Ok(Json(saved))
}

pub async fn respond_to_request(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Path(request_id): Path<Uuid>,
    Json(payload): Json<DonorRespondPayload>,
) -> Result<Json<DonorResponseRecord>, AppError> {
    ensure_verified_role(&user, &[UserRole::Donor])?;

    let mut req = state
        .domain
        .get_blood_request(request_id)
        .await?
        .ok_or_else(|| AppError::NotFound("Blood request not found.".to_string()))?;

    if matches!(
        req.status,
        RequestStatus::Fulfilled | RequestStatus::Cancelled | RequestStatus::Expired
    ) {
        return Err(AppError::Conflict(
            "This blood request is no longer accepting responses.".to_string(),
        ));
    }

    let now = Utc::now();
    // Location sharing is permitted ONLY when the donor accepts AND grants explicit consent.
    let grant_loc =
        payload.decision == DonorDecision::Accepted && payload.grant_location_sharing;

    let response = DonorResponseRecord {
        id: Uuid::new_v4(),
        request_id,
        donor_user_id: user.id,
        decision: payload.decision,
        location_sharing_granted: grant_loc,
        message: payload
            .message
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty()),
        responded_at: now,
    };

    let saved_resp = state.domain.upsert_donor_response(response).await?;

    if payload.decision == DonorDecision::Accepted {
        req.status = RequestStatus::ResponseReceived;
        req.updated_at = now;
        let _ = state.domain.update_blood_request(req.clone()).await?;

        if grant_loc {
            let perm = LocationPermission {
                id: Uuid::new_v4(),
                request_id,
                donor_user_id: user.id,
                recipient_user_id: req.requester_user_id,
                active: true,
                latitude: payload.latitude,
                longitude: payload.longitude,
                approx_area: payload
                    .approx_area
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty()),
                granted_at: now,
                expires_at: now + Duration::hours(4),
                revoked_at: None,
            };
            let _ = state.domain.upsert_location_permission(perm).await?;
        }

        state
            .domain
            .create_notification(NotificationRecord {
                id: Uuid::new_v4(),
                recipient_user_id: req.requester_user_id,
                category: "donor_response".to_string(),
                severity: "info".to_string(),
                title: "A voluntary donor accepted your request".to_string(),
                body: format!(
                    "Donor {} responded to your {} request for {}.{}",
                    user.display_name,
                    req.blood_group.as_str(),
                    req.hospital_name,
                    if grant_loc {
                        " Temporary location permission was granted."
                    } else {
                        " Location sharing was not enabled."
                    }
                ),
                language: LanguageCode::En,
                related_entity_type: Some("blood_request".to_string()),
                related_entity_id: Some(request_id),
                read_at: None,
                created_at: now,
            })
            .await?;

        // Send the accepting DONOR further patient/hospital coordination details & directions.
        let requester_label = state
            .users
            .find_by_id(req.requester_user_id)
            .await?
            .map(|u| u.display_name)
            .unwrap_or_else(|| "Authorized Requester".to_string());
        let destination = format!(
            "{} {} {}",
            req.hospital_name,
            req.location_details.as_deref().unwrap_or(""),
            req.city
        )
        .trim()
        .replace(' ', "+");
        let map_link = format!("https://www.google.com/maps/dir/?api=1&destination={destination}");
        let ward_part = req
            .location_details
            .as_deref()
            .map(|l| format!(" | Ward/Location: {l}"))
            .unwrap_or_default();
        let note_part = req
            .notes
            .as_deref()
            .map(|n| format!(" | Notes: {n}"))
            .unwrap_or_default();

        state
            .domain
            .create_notification(NotificationRecord {
                id: Uuid::new_v4(),
                recipient_user_id: user.id,
                category: "request_accepted".to_string(),
                severity: "info".to_string(),
                title: format!(
                    "Accepted: {} {} at {}",
                    req.blood_group.as_str(),
                    req.component_code,
                    req.hospital_name
                ),
                body: format!(
                    "Thank you for volunteering! Requester: {requester_label} | Units: {} ({:?}) | Hospital: {}, {}{ward_part}{note_part} | Directions: {map_link} (Final eligibility will be checked onsite by medical staff.)",
                    req.units_needed, req.urgency, req.hospital_name, req.city
                ),
                language: user.preferred_language,
                related_entity_type: Some("blood_request".to_string()),
                related_entity_id: Some(request_id),
                read_at: None,
                created_at: now,
            })
            .await?;

        // Also alert active Hospitals & Blood Banks that a voluntary donor accepted.
        for acct in state.users.list_all().await? {
            let is_facility = acct.account_status == crate::models::user::AccountStatus::Active
                && matches!(acct.verified_role, Some(UserRole::Hospital | UserRole::BloodBank));
            if is_facility && acct.id != req.requester_user_id && acct.id != user.id {
                state
                    .domain
                    .create_notification(NotificationRecord {
                        id: Uuid::new_v4(),
                        recipient_user_id: acct.id,
                        category: "donor_response".to_string(),
                        severity: "info".to_string(),
                        title: format!(
                            "Donor accepted {} request ({})",
                            req.blood_group.as_str(),
                            req.city
                        ),
                        body: format!(
                            "A voluntary donor accepted the {} unit(s) {} request for {}, {}.",
                            req.units_needed, req.blood_group.as_str(), req.hospital_name, req.city
                        ),
                        language: acct.preferred_language,
                        related_entity_type: Some("blood_request".to_string()),
                        related_entity_id: Some(request_id),
                        read_at: None,
                        created_at: now,
                    })
                    .await?;
            }
        }
    }

    Ok(Json(saved_resp))
}

pub async fn list_request_locations(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Path(request_id): Path<Uuid>,
) -> Result<Json<Vec<LocationPermission>>, AppError> {
    let req = state
        .domain
        .get_blood_request(request_id)
        .await?
        .ok_or_else(|| AppError::NotFound("Blood request not found.".to_string()))?;

    let is_authorized = req.requester_user_id == user.id
        || matches!(user.verified_role, Some(UserRole::Admin | UserRole::Hospital));

    let perms = state
        .domain
        .list_location_permissions_for_request(request_id)
        .await?;

    let now = Utc::now();
    let visible = perms
        .into_iter()
        .filter(|p| p.active && now <= p.expires_at && (is_authorized || p.donor_user_id == user.id))
        .collect();

    Ok(Json(visible))
}

pub async fn revoke_location_permission(
    State(state): State<AppState>,
    AuthenticatedUser(user): AuthenticatedUser,
    Path(perm_id): Path<Uuid>,
) -> Result<Json<LocationPermission>, AppError> {
    let mut perm = state
        .domain
        .get_location_permission(perm_id)
        .await?
        .ok_or_else(|| AppError::NotFound("Location permission not found.".to_string()))?;

    if perm.donor_user_id != user.id && user.verified_role != Some(UserRole::Admin) {
        return Err(AppError::forbidden(
            "insufficient_role",
            "Only the donor (or an administrator) may revoke this location permission.",
        ));
    }

    perm.active = false;
    perm.revoked_at = Some(Utc::now());
    let saved = state.domain.upsert_location_permission(perm).await?;
    Ok(Json(saved))
}
