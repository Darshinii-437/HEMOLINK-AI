use chrono::{Duration, Utc};
use serde_json::json;
use uuid::Uuid;

use crate::error::AppError;
use crate::models::domain::{
    compute_freshness, AgentCapability, AgentToolLog, BloodGroup, BloodRequest,
    ConversationSession, NotificationRecord, PendingAgentAction, RequestStatus, RequestUrgency,
    UnitStatus,
};
use crate::models::user::{AccountStatus, LanguageCode, UserRecord, UserRole};
use crate::state::AppState;

pub struct ActOutcome {
    pub reply: String,
    pub pending_action: Option<PendingAgentAction>,
    pub data: Option<serde_json::Value>,
}

/// Authorized read/write tool execution for the single unified AI orchestrator.
/// Mutating actions NEVER execute without explicit user confirmation via `pending_action`.
pub async fn try_handle_act(
    state: &AppState,
    user: &UserRecord,
    session: &mut ConversationSession,
    input: &str,
    language: LanguageCode,
) -> Result<Option<ActOutcome>, AppError> {
    let lower = input.to_ascii_lowercase();
    let now = Utc::now();

    let is_educational_question = lower.starts_with("what is ")
        || lower.starts_with("what are ")
        || lower.starts_with("what happens ")
        || lower.starts_with("explain ")
        || lower.starts_with("why ")
        || lower.starts_with("how do ")
        || lower.starts_with("how does ")
        || lower.starts_with("tell me about ")
        || lower.starts_with("difference between ")
        || lower.contains("are blood banks safe")
        || lower.contains("how to update inventory");
    let group_hint = detect_blood_group(input);

    // 1. Read-only: Search verified blood inventory (strictly action/availability intent, not general questions!)
    let wants_stock_check = ((group_hint.is_some()
        && (lower.contains("available")
            || lower.contains("availability")
            || lower.contains("stock")
            || lower.contains("have")
            || lower.contains("find")
            || lower.contains("irukka")
            || lower.contains("iruku")
            || lower.contains("kedaikum")
            || lower.contains("venum")
            || lower.contains("chahiye")
            || lower.contains("hai kya")
            || lower.contains("உள்ளதா")
            || lower.contains("இருப்பு")
            || lower.contains("उपलब्ध")
            || lower.contains("भंडार")))
        || lower.contains("check stock")
        || lower.contains("blood stock")
        || lower.contains("live stock")
        || lower.contains("check inventory")
        || lower.contains("check availability")
        || lower.contains("is blood available")
        || lower.contains("find blood")
        || lower.contains("units available")
        || lower.contains("இரத்த இருப்பு")
        || lower.contains("ब्लड स्टॉक"))
        && !is_educational_question
        && !lower.contains("notify")
        && !lower.contains("create request");

    if wants_stock_check {
        let group = group_hint;
        let units = state
            .domain
            .list_blood_units(None, group, None)
            .await?
            .into_iter()
            .filter(|u| u.status == UnitStatus::Available)
            .collect::<Vec<_>>();

        let total = units.len();
        let live_count = units
            .iter()
            .filter(|u| matches!(compute_freshness(u.updated_at, now), crate::models::domain::DataFreshness::Live))
            .count();

        state
            .domain
            .append_agent_tool_log(AgentToolLog {
                id: Uuid::new_v4(),
                session_id: session.id,
                actor_user_id: user.id,
                capability: AgentCapability::Act,
                tool_name: "search_blood_inventory".to_string(),
                authorization_status: "allowed".to_string(),
                execution_outcome: "success".to_string(),
                summary: format!("group={:?}, matched_units={total}", group.map(|g| g.as_str())),
                occurred_at: now,
            })
            .await?;

        let group_label = group.map(|g| g.as_str()).unwrap_or("all blood groups");
        let reply = if total == 0 {
            match language {
                LanguageCode::Ta => format!("{group_label} க்கு தற்போது சரிபார்க்கப்பட்ட இரத்த இருப்பு பதிவுகள் இல்லை. புதிய இருப்பை இரத்த வங்கிகள் புதுப்பிக்கும்போது இங்கு காணலாம்."),
                LanguageCode::Hi => format!("{group_label} के लिए वर्तमान में कोई सत्यापित रक्त यूनिट रिकॉर्ड उपलब्ध नहीं है। वास्तविक उपलब्धता के लिए सत्यापित ब्लड बैंक से संपर्क करें।"),
                LanguageCode::En => format!("No verified available units are currently recorded for {group_label}. HEMO LINK AI never fabricates stock — please check again or contact a verified blood bank directly."),
            }
        } else {
            match language {
                LanguageCode::Ta => format!("{group_label} க்கு {total} சரிபார்க்கப்பட்ட அலகு(கள்) உள்ளன ({live_count} கடந்த 15 நிமிடங்களில் புதுப்பிக்கப்பட்டவை)."),
                LanguageCode::Hi => format!("{group_label} के लिए {total} सत्यापित यूनिट उपलब्ध हैं ({live_count} पिछले 15 मिनट में अपडेट की गईं)।"),
                LanguageCode::En => format!("Verified inventory reports {total} available unit(s) for {group_label} ({live_count} updated within the last 15 minutes). Review the Blood Inventory / Facilities view for FEFO ordering and timestamps."),
            }
        };

        return Ok(Some(ActOutcome {
            reply,
            pending_action: None,
            data: Some(json!({
                "tool": "search_blood_inventory",
                "bloodGroup": group.map(|g| g.as_str()),
                "availableCount": total,
                "liveCount": live_count,
            })),
        }));
    }

    // 2. Read-only: Search verified facilities (strictly lookup intent, never hijacking educational questions!)
    let wants_facility_lookup = (lower.contains("nearby")
        || lower.contains("nearest")
        || lower.contains("find blood bank")
        || lower.contains("find hospital")
        || lower.contains("list blood bank")
        || lower.contains("list hospital")
        || lower.contains("show blood bank")
        || lower.contains("show hospital")
        || lower.contains("blood bank near")
        || lower.contains("hospital near")
        || lower.contains("where is")
        || lower.contains("verified facilities")
        || lower.contains("registered blood bank")
        || lower.contains("registered hospital")
        || lower.contains("enga iruku")
        || lower.contains("enga irukka")
        || lower.contains("maruthuvamanai")
        || lower.contains("aspatal")
        || lower.contains("kahan hai")
        || lower.contains("அருகில்")
        || lower.contains("அருகிலுள்ள")
        || lower.contains("नजदीकी")
        || lower.contains("निकटतम"))
        && !is_educational_question;

    if wants_facility_lookup {
        let all_users = state.users.list_all().await?;
        let facilities: Vec<_> = all_users
            .into_iter()
            .filter(|u| {
                u.account_status == AccountStatus::Active
                    && matches!(u.verified_role, Some(UserRole::Hospital | UserRole::BloodBank))
            })
            .collect();

        state
            .domain
            .append_agent_tool_log(AgentToolLog {
                id: Uuid::new_v4(),
                session_id: session.id,
                actor_user_id: user.id,
                capability: AgentCapability::Act,
                tool_name: "search_verified_facilities".to_string(),
                authorization_status: "allowed".to_string(),
                execution_outcome: "success".to_string(),
                summary: format!("verified_facilities={}", facilities.len()),
                occurred_at: now,
            })
            .await?;

        let names: Vec<String> = facilities
            .iter()
            .filter_map(|f| f.organization.as_ref().map(|o| format!("{} ({})", o.organization_name, o.city)))
            .collect();
        let reply = if names.is_empty() {
            match language {
                LanguageCode::Ta => "தற்போது சரிபார்க்கப்பட்ட மருத்துவமனைகள் அல்லது இரத்த வங்கிகள் எதுவும் பதிவு செய்யப்படவில்லை.".to_string(),
                LanguageCode::Hi => "वर्तमान में कोई सत्यापित अस्पताल या ब्लड बैंक पंजीकृत नहीं है।".to_string(),
                LanguageCode::En => "No verified hospitals or blood banks are registered and approved yet.".to_string(),
            }
        } else {
            match language {
                LanguageCode::Ta => format!("செயலில் உள்ள மருத்துவமனைகள் / இரத்த வங்கிகள்: {}.", names.join(", ")),
                LanguageCode::Hi => format!("सक्रिय अस्पताल / ब्लड बैंक: {}.", names.join(", ")),
                LanguageCode::En => format!("Active hospitals and blood banks: {}.", names.join(", ")),
            }
        };
        return Ok(Some(ActOutcome {
            reply,
            pending_action: None,
            data: Some(json!({
                "tool": "search_verified_facilities",
                "count": facilities.len(),
            })),
        }));
    }

    // 3. Read-only: Request status summary
    if lower.contains("request status")
        || lower.contains("my requests")
        || lower.contains("my blood request")
        || lower.contains("track request")
        || lower.contains("track my request")
        || lower.contains("status of my request")
        || lower.contains("en request")
        || lower.contains("mera request")
    {
        let reqs = state.domain.list_blood_requests().await?;
        let mine: Vec<_> = reqs
            .into_iter()
            .filter(|r| {
                r.requester_user_id == user.id
                    || matches!(user.verified_role, Some(UserRole::Admin | UserRole::Hospital | UserRole::BloodBank))
            })
            .collect();

        state
            .domain
            .append_agent_tool_log(AgentToolLog {
                id: Uuid::new_v4(),
                session_id: session.id,
                actor_user_id: user.id,
                capability: AgentCapability::Act,
                tool_name: "get_request_status".to_string(),
                authorization_status: "allowed".to_string(),
                execution_outcome: "success".to_string(),
                summary: format!("returned={}", mine.len()),
                occurred_at: now,
            })
            .await?;

        let reply = if mine.is_empty() {
            match language {
                LanguageCode::Ta => "தற்போது செயலில் உள்ள இரத்தக் கோரிக்கைகள் எதுவும் இல்லை.".to_string(),
                LanguageCode::Hi => "वर्तमान में आपका कोई सक्रिय रक्त अनुरोध दर्ज नहीं है।".to_string(),
                LanguageCode::En => "You have no active blood requests recorded right now.".to_string(),
            }
        } else {
            let summary: Vec<String> = mine
                .iter()
                .take(5)
                .map(|r| format!("{} {} ({:?}) at {}", r.units_needed, r.blood_group.as_str(), r.status, r.hospital_name))
                .collect();
            match language {
                LanguageCode::Ta => format!("சமீபத்திய கோரிக்கை நிலைகள்: {}.", summary.join("; ")),
                LanguageCode::Hi => format!("नवीनतम अनुरोध स्थिति: {}.", summary.join("; ")),
                LanguageCode::En => format!("Latest request status from backend records: {}.", summary.join("; ")),
            }
        };
        return Ok(Some(ActOutcome {
            reply,
            pending_action: None,
            data: Some(json!({ "tool": "get_request_status", "count": mine.len() })),
        }));
    }

    // 4. Mutating (Confirmation required): Notify available consented donors
    if lower.contains("notify") && lower.contains("donor") {
        let authorized = user.account_status == AccountStatus::Active
            && matches!(
                user.verified_role,
                Some(UserRole::Patient | UserRole::Hospital | UserRole::BloodBank | UserRole::Admin)
            );
        if !authorized {
            state
                .domain
                .append_agent_tool_log(AgentToolLog {
                    id: Uuid::new_v4(),
                    session_id: session.id,
                    actor_user_id: user.id,
                    capability: AgentCapability::Act,
                    tool_name: "notify_consented_donors".to_string(),
                    authorization_status: "denied".to_string(),
                    execution_outcome: "forbidden".to_string(),
                    summary: "Caller lacks verified requester/facility authorization".to_string(),
                    occurred_at: now,
                })
                .await?;
            return Ok(Some(ActOutcome {
                reply: match language {
                    LanguageCode::Ta => "உங்கள் தற்போதைய கணக்குப் பங்கு மூலம் கொடையாளர்களுக்கு அறிவிப்பு அனுப்ப அனுமதி இல்லை.".to_string(),
                    LanguageCode::Hi => "आपकी वर्तमान भूमिका से रक्तदाताओं को अधिसूचना भेजने की अनुमति नहीं है।".to_string(),
                    LanguageCode::En => "You are not authorized to dispatch donor notifications with your current role.".to_string(),
                },
                pending_action: None,
                data: None,
            }));
        }

        let Some(group) = detect_blood_group(input) else {
            return Ok(Some(ActOutcome {
                reply: match language {
                    LanguageCode::Ta => "கொடையாளர்களுக்கு அறிவிப்பு அனுப்ப எந்த இரத்த வகை (உதாரணம்: O+ அல்லது B-) தேவை என்பதைக் குறிப்பிடவும்.".to_string(),
                    LanguageCode::Hi => "रक्तदाताओं को अधिसूचित करने के लिए कृपया रक्त समूह (जैसे O+ या B-) बताएं।".to_string(),
                    LanguageCode::En => "Please specify which blood group (for example, O+ or B-) you want to notify consented available donors for.".to_string(),
                },
                pending_action: None,
                data: None,
            }));
        };

        let donors = state.domain.find_matching_donors(group, "").await?;
        let token = Uuid::new_v4().to_string();
        let pending = PendingAgentAction {
            token,
            tool_name: "notify_consented_donors".to_string(),
            summary: format!(
                "Send an emergency alert to {} available consented {} donor(s)? (No private contact data will be exposed.)",
                donors.len(),
                group.as_str()
            ),
            payload_json: json!({
                "bloodGroup": group.as_str(),
                "matchedCount": donors.len(),
            }),
            created_at: now,
            expires_at: now + Duration::minutes(10),
        };
        session.pending_action = Some(pending.clone());

        state
            .domain
            .append_agent_tool_log(AgentToolLog {
                id: Uuid::new_v4(),
                session_id: session.id,
                actor_user_id: user.id,
                capability: AgentCapability::Act,
                tool_name: "notify_consented_donors".to_string(),
                authorization_status: "confirmation_required".to_string(),
                execution_outcome: "awaiting_user_confirmation".to_string(),
                summary: format!("group={}, target_count={}", group.as_str(), donors.len()),
                occurred_at: now,
            })
            .await?;

        return Ok(Some(ActOutcome {
            reply: format!(
                "Before dispatching alerts, please confirm: {}",
                pending.summary
            ),
            pending_action: Some(pending),
            data: None,
        }));
    }

    // 5. Mutating (Confirmation required): Create emergency blood request via assistant
    if lower.contains("create request") || lower.contains("need blood") {
        let Some(group) = detect_blood_group(input) else {
            return Ok(Some(ActOutcome {
                reply: match language {
                    LanguageCode::Ta => "இரத்தக் கோரிக்கை உருவாக்க இரத்த வகையைக் குறிப்பிடவும் (உதாரணம்: \"Create request for O+ blood\").".to_string(),
                    LanguageCode::Hi => "रक्त अनुरोध बनाने के लिए कृपया रक्त समूह लिखें (जैसे \"Create request for O+ blood\")।".to_string(),
                    LanguageCode::En => "To draft a blood request, please mention the required blood group (e.g., \"Create request for O+ blood\").".to_string(),
                },
                pending_action: None,
                data: None,
            }));
        };
        let token = Uuid::new_v4().to_string();
        let pending = PendingAgentAction {
            token,
            tool_name: "create_blood_request".to_string(),
            summary: format!(
                "Create a new urgent blood request for 1 unit of {} (PRBC)? You can update hospital/city details immediately afterward.",
                group.as_str()
            ),
            payload_json: json!({
                "bloodGroup": group.as_str(),
                "componentCode": "prbc",
                "unitsNeeded": 1
            }),
            created_at: now,
            expires_at: now + Duration::minutes(10),
        };
        session.pending_action = Some(pending.clone());

        state
            .domain
            .append_agent_tool_log(AgentToolLog {
                id: Uuid::new_v4(),
                session_id: session.id,
                actor_user_id: user.id,
                capability: AgentCapability::Act,
                tool_name: "create_blood_request".to_string(),
                authorization_status: "confirmation_required".to_string(),
                execution_outcome: "awaiting_user_confirmation".to_string(),
                summary: format!("draft group={}", group.as_str()),
                occurred_at: now,
            })
            .await?;

        return Ok(Some(ActOutcome {
            reply: format!("Please confirm before I create this backend record: {}", pending.summary),
            pending_action: Some(pending),
            data: None,
        }));
    }

    Ok(None)
}

/// Executes or cancels a pending sensitive action strictly after explicit confirmation.
pub async fn execute_pending_action(
    state: &AppState,
    user: &UserRecord,
    session: &mut ConversationSession,
    token: &str,
    confirm: bool,
) -> Result<String, AppError> {
    let now = Utc::now();
    let Some(pending) = session.pending_action.take() else {
        return Err(AppError::NotFound(
            "No pending confirmation action exists for this session.".to_string(),
        ));
    };

    if pending.token != token {
        session.pending_action = Some(pending);
        return Err(AppError::BadRequest(
            "Confirmation token mismatch. Action was not executed.".to_string(),
        ));
    }

    if now > pending.expires_at {
        return Err(AppError::BadRequest(
            "This confirmation request has expired. Please ask again.".to_string(),
        ));
    }

    if !confirm {
        state
            .domain
            .append_agent_tool_log(AgentToolLog {
                id: Uuid::new_v4(),
                session_id: session.id,
                actor_user_id: user.id,
                capability: AgentCapability::Act,
                tool_name: pending.tool_name,
                authorization_status: "allowed".to_string(),
                execution_outcome: "cancelled_by_user".to_string(),
                summary: "User cancelled pending action".to_string(),
                occurred_at: now,
            })
            .await?;
        return Ok(match session.language {
            LanguageCode::Ta => "செயல் ரத்து செய்யப்பட்டது. எந்த மாற்றமும் செய்யப்படவில்லை.".to_string(),
            LanguageCode::Hi => "कार्रवाई रद्द की गई। बैकएंड में कोई बदलाव नहीं किया गया।".to_string(),
            LanguageCode::En => "Action cancelled. No changes were executed on the backend.".to_string(),
        });
    }

    match pending.tool_name.as_str() {
        "notify_consented_donors" => {
            let group_str = pending
                .payload_json
                .get("bloodGroup")
                .and_then(|v| v.as_str())
                .unwrap_or("O+");
            let group = BloodGroup::parse_loose(group_str).unwrap_or(BloodGroup::OPos);
            let donors = state.domain.find_matching_donors(group, "").await?;
            let mut sent = 0usize;
            for d in donors {
                state
                    .domain
                    .create_notification(NotificationRecord {
                        id: Uuid::new_v4(),
                        recipient_user_id: d.user_id,
                        category: "emergency_request".to_string(),
                        severity: "critical".to_string(),
                        title: format!("Voluntary {} blood alert", group.as_str()),
                        body: "An authorized requester is seeking voluntary donors. Open Emergency Requests to review and voluntarily accept or decline.".to_string(),
                        language: LanguageCode::En,
                        related_entity_type: None,
                        related_entity_id: None,
                        read_at: None,
                        created_at: now,
                    })
                    .await?;
                sent += 1;
            }
            state
                .domain
                .append_agent_tool_log(AgentToolLog {
                    id: Uuid::new_v4(),
                    session_id: session.id,
                    actor_user_id: user.id,
                    capability: AgentCapability::Act,
                    tool_name: "notify_consented_donors".to_string(),
                    authorization_status: "allowed".to_string(),
                    execution_outcome: "executed".to_string(),
                    summary: format!("dispatched={sent}, group={}", group.as_str()),
                    occurred_at: now,
                })
                .await?;
            Ok(format!(
                "Verified backend result: dispatched {sent} notification(s) to consented available {} donor(s).",
                group.as_str()
            ))
        }
        "create_blood_request" => {
            let group_str = pending
                .payload_json
                .get("bloodGroup")
                .and_then(|v| v.as_str())
                .unwrap_or("O+");
            let group = BloodGroup::parse_loose(group_str).unwrap_or(BloodGroup::OPos);
            let donors = state.domain.find_matching_donors(group, "").await?;
            let units = state
                .domain
                .list_blood_units(None, Some(group), Some("prbc"))
                .await?
                .into_iter()
                .filter(|u| u.status == UnitStatus::Available)
                .count();

            let req = BloodRequest {
                id: Uuid::new_v4(),
                requester_user_id: user.id,
                blood_group: group,
                component_code: "prbc".to_string(),
                units_needed: 1,
                urgency: RequestUrgency::Urgent,
                hospital_name: "To be specified by requester".to_string(),
                city: "Pending location".to_string(),
                location_details: None,
                notes: Some("Created via HEMO LINK AI assistant confirmation".to_string()),
                status: if units > 0 || !donors.is_empty() {
                    RequestStatus::Searching
                } else {
                    RequestStatus::Created
                },
                matching_bank_count: usize::from(units > 0),
                matching_donor_count: donors.len(),
                data_freshness_note: "Checked against verified live backend store at creation time"
                    .to_string(),
                expires_at: now + Duration::hours(24),
                created_at: now,
                updated_at: now,
            };
            let saved = state.domain.create_blood_request(req).await?;
            state
                .domain
                .append_agent_tool_log(AgentToolLog {
                    id: Uuid::new_v4(),
                    session_id: session.id,
                    actor_user_id: user.id,
                    capability: AgentCapability::Act,
                    tool_name: "create_blood_request".to_string(),
                    authorization_status: "allowed".to_string(),
                    execution_outcome: "executed".to_string(),
                    summary: format!("created request_id={}", saved.id),
                    occurred_at: now,
                })
                .await?;
            Ok(format!(
                "Verified backend result: blood request {} created for {} PRBC (status: {:?}, matched donors: {}). Open Emergency Requests to complete hospital details.",
                saved.id,
                group.as_str(),
                saved.status,
                donors.len()
            ))
        }
        other => Err(AppError::BadRequest(format!("Unsupported pending action '{other}'"))),
    }
}

fn detect_blood_group(input: &str) -> Option<BloodGroup> {
    let upper = input.to_ascii_uppercase();
    for (needle, group) in [
        ("AB+", BloodGroup::ABPos),
        ("AB-", BloodGroup::ABNeg),
        ("AB POSITIVE", BloodGroup::ABPos),
        ("AB NEGATIVE", BloodGroup::ABNeg),
        ("O+", BloodGroup::OPos),
        ("O-", BloodGroup::ONeg),
        ("O POSITIVE", BloodGroup::OPos),
        ("O NEGATIVE", BloodGroup::ONeg),
        ("A+", BloodGroup::APos),
        ("A-", BloodGroup::ANeg),
        ("A POSITIVE", BloodGroup::APos),
        ("A NEGATIVE", BloodGroup::ANeg),
        ("B+", BloodGroup::BPos),
        ("B-", BloodGroup::BNeg),
        ("B POSITIVE", BloodGroup::BPos),
        ("B NEGATIVE", BloodGroup::BNeg),
    ] {
        if upper.contains(needle) {
            return Some(group);
        }
    }
    None
}
