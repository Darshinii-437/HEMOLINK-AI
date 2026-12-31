use chrono::Utc;
use uuid::Uuid;

use crate::agent::{act, guide, llm, safety, understand};
use crate::error::AppError;
use crate::models::domain::{
    AgentCapability, AgentToolLog, AgentTurn, AssistantConfirmRequest, AssistantMessageRequest,
    AssistantResponse,
};
use crate::models::user::{UserRecord, UserRole};
use crate::state::AppState;

const MAX_RECENT_TURNS: usize = 16;

/// Single central orchestration layer for HEMO LINK AI.
/// Routes every user turn into one of three internal capabilities: UNDERSTAND, GUIDE, or ACT.
pub async fn process_message(
    state: &AppState,
    user: &UserRecord,
    req: AssistantMessageRequest,
) -> Result<AssistantResponse, AppError> {
    let input = req.message.trim();
    if input.is_empty() {
        return Err(AppError::BadRequest("Message cannot be empty.".to_string()));
    }
    if input.len() > 2000 {
        return Err(AppError::BadRequest("Message exceeds 2000 character limit.".to_string()));
    }

    let now = Utc::now();
    let mut session = state.domain.get_or_create_session(user.id).await?;
    let fallback_lang = req.language.unwrap_or(session.language);
    let language = detect_language(input, fallback_lang);
    session.language = language;
    if req.current_module.is_some() {
        session.current_module = req.current_module;
    }

    // 1. Hard safety & clinical boundary check
    if let Some(safety_reply) = safety::check_safety_block(input, language) {
        append_turn(&mut session, "user", input, None, now);
        append_turn(
            &mut session,
            "assistant",
            &safety_reply,
            Some(AgentCapability::Understand),
            now,
        );
        session.updated_at = now;
        let saved = state.domain.save_session(session).await?;
        state
            .domain
            .append_agent_tool_log(AgentToolLog {
                id: Uuid::new_v4(),
                session_id: saved.id,
                actor_user_id: user.id,
                capability: AgentCapability::Understand,
                tool_name: "safety_guardrail".to_string(),
                authorization_status: "denied".to_string(),
                execution_outcome: "refused_clinical_or_organ_rule".to_string(),
                summary: "Safety guardrail triggered".to_string(),
                occurred_at: now,
            })
            .await?;

        return Ok(AssistantResponse {
            session_id: saved.id,
            capability_used: AgentCapability::Understand,
            reply: safety_reply,
            language,
            active_workflow: saved.active_workflow,
            workflow_step: saved.workflow_step,
            sources: vec!["HEMO LINK AI Safety Policy".to_string()],
            pending_action: saved.pending_action,
            safety_disclaimer: Some(
                "Educational coordination assistant only — never replaces qualified clinical judgment.".to_string(),
            ),
            data: None,
        });
    }

    // 2. GUIDE capability (step-by-step stateful workflow guidance & resume)
    if let Some(guide_reply) = guide::handle_guide_intent(input, &mut session, language) {
        append_turn(&mut session, "user", input, None, now);
        append_turn(
            &mut session,
            "assistant",
            &guide_reply,
            Some(AgentCapability::Guide),
            now,
        );
        session.updated_at = now;
        let saved = state.domain.save_session(session).await?;
        return Ok(AssistantResponse {
            session_id: saved.id,
            capability_used: AgentCapability::Guide,
            reply: guide_reply,
            language,
            active_workflow: saved.active_workflow,
            workflow_step: saved.workflow_step,
            sources: vec!["HEMO LINK AI Workflow Guide".to_string()],
            pending_action: saved.pending_action,
            safety_disclaimer: None,
            data: None,
        });
    }

    // 3. ACT capability (role-checked backend tools + confirmation gate)
    if let Some(outcome) = act::try_handle_act(state, user, &mut session, input, language).await? {
        append_turn(&mut session, "user", input, None, now);
        append_turn(
            &mut session,
            "assistant",
            &outcome.reply,
            Some(AgentCapability::Act),
            now,
        );
        session.updated_at = now;
        let saved = state.domain.save_session(session).await?;
        return Ok(AssistantResponse {
            session_id: saved.id,
            capability_used: AgentCapability::Act,
            reply: outcome.reply,
            language,
            active_workflow: saved.active_workflow,
            workflow_step: saved.workflow_step,
            sources: vec!["Verified Backend API Store".to_string()],
            pending_action: outcome.pending_action,
            safety_disclaimer: Some(
                "Verify physical blood-bank records and clinical suitability directly before transfusion.".to_string(),
            ),
            data: outcome.data,
        });
    }

    // 3b. Strict medical / blood-donation domain scope check (refuses non-medical queries before hitting LLM)
    if let Some(scope_reply) = safety::check_non_medical_block(input, language) {
        append_turn(&mut session, "user", input, None, now);
        append_turn(
            &mut session,
            "assistant",
            &scope_reply,
            Some(AgentCapability::Understand),
            now,
        );
        session.updated_at = now;
        let saved = state.domain.save_session(session).await?;
        return Ok(AssistantResponse {
            session_id: saved.id,
            capability_used: AgentCapability::Understand,
            reply: scope_reply,
            language,
            active_workflow: saved.active_workflow,
            workflow_step: saved.workflow_step,
            sources: vec!["HEMO LINK AI Medical Scope Policy".to_string()],
            pending_action: saved.pending_action,
            safety_disclaimer: Some(
                "Medical, blood donation, organ donation awareness, and HEMO LINK AI questions only.".to_string(),
            ),
            data: None,
        });
    }

    // 4. UNDERSTAND capability: try optional real Gemini LLM first (when GEMINI_API_KEY is configured),
    // then fall back to the expanded 20+ topic grounded knowledge engine, and never repeat a blind boilerplate wall.
    let units = state
        .domain
        .list_blood_units(None, None, None)
        .await
        .unwrap_or_default();
    let mut group_counts = std::collections::BTreeMap::<&str, usize>::new();
    for u in units.iter().filter(|u| u.status == crate::models::domain::UnitStatus::Available) {
        *group_counts.entry(u.blood_group.as_str()).or_insert(0) += 1;
    }
    let avail_units: usize = group_counts.values().sum();
    let group_breakdown = if group_counts.is_empty() {
        "none".to_string()
    } else {
        group_counts
            .iter()
            .map(|(g, c)| format!("{g}:{c}"))
            .collect::<Vec<_>>()
            .join(", ")
    };
    let active_reqs = state
        .domain
        .list_blood_requests()
        .await
        .unwrap_or_default()
        .len();
    let facility_list: Vec<String> = state
        .users
        .list_all()
        .await
        .unwrap_or_default()
        .into_iter()
        .filter(|u| {
            u.account_status == crate::models::user::AccountStatus::Active
                && matches!(
                    u.verified_role,
                    Some(crate::models::user::UserRole::Hospital | crate::models::user::UserRole::BloodBank)
                )
        })
        .filter_map(|u| u.organization.map(|o| format!("{} ({})", o.organization_name, o.city)))
        .collect();
    let verified_facilities = facility_list.len();
    let facility_names = if facility_list.is_empty() {
        "none".to_string()
    } else {
        facility_list.join("; ")
    };
    let live_snapshot = format!(
        "available_blood_units={avail_units} [{group_breakdown}], total_requests={active_reqs}, active_facilities={verified_facilities} [{facility_names}]"
    );

    let role_label = match user.verified_role {
        Some(UserRole::Donor) => "Voluntary Donor",
        Some(UserRole::Patient) => "Patient / Family Requester",
        Some(UserRole::Hospital) => "Hospital",
        Some(UserRole::BloodBank) => "Blood Bank",
        Some(UserRole::Admin) => "Platform Administrator",
        None => "New User",
    };

    let (reply, sources, response_data) = if let Some(llm_reply) = llm::generate_grounded_reply(
        input,
        &user.display_name,
        role_label,
        language,
        &session.recent_turns,
        &live_snapshot,
    )
    .await
    {
        let mut src_labels = vec![match (llm_reply.provider, llm_reply.web_search_used) {
            ("gemini", true) => "Gemini · Live Web Search Grounding".to_string(),
            ("gemini", false) => "Gemini AI Assistant".to_string(),
            ("openai", _) => "OpenAI Assistant".to_string(),
            ("claude", _) => "Claude Assistant".to_string(),
            _ => "HEMO LINK AI Assistant".to_string(),
        }];
        for ws in &llm_reply.web_sources {
            src_labels.push(ws.title.clone());
        }
        let data = serde_json::json!({
            "provider": llm_reply.provider,
            "webSearchUsed": llm_reply.web_search_used,
            "webSources": llm_reply.web_sources,
        });
        (llm_reply.text, src_labels, Some(data))
    } else if let Some((text, src)) =
        understand::retrieve_role_aware_reply(input, language, user.verified_role, &user.display_name)
    {
        (
            text,
            src,
            Some(serde_json::json!({ "provider": "offline", "webSearchUsed": false, "webSources": [] })),
        )
    } else {
        (
            understand::dynamic_fallback(input, language),
            vec!["HEMO LINK AI Offline Knowledge Engine".to_string()],
            Some(serde_json::json!({ "provider": "offline", "webSearchUsed": false, "webSources": [] })),
        )
    };

    append_turn(&mut session, "user", input, None, now);
    append_turn(
        &mut session,
        "assistant",
        &reply,
        Some(AgentCapability::Understand),
        now,
    );
    session.updated_at = now;
    let saved = state.domain.save_session(session).await?;

    Ok(AssistantResponse {
        session_id: saved.id,
        capability_used: AgentCapability::Understand,
        reply,
        language,
        active_workflow: saved.active_workflow,
        workflow_step: saved.workflow_step,
        sources,
        pending_action: saved.pending_action,
        safety_disclaimer: Some(
            "Informational support only — consult authorized medical personnel for clinical decisions.".to_string(),
        ),
        data: response_data,
    })
}

pub async fn confirm_action(
    state: &AppState,
    user: &UserRecord,
    req: AssistantConfirmRequest,
) -> Result<AssistantResponse, AppError> {
    let now = Utc::now();
    let mut session = state.domain.get_or_create_session(user.id).await?;
    let reply = act::execute_pending_action(state, user, &mut session, &req.action_token, req.confirm)
        .await?;
    append_turn(
        &mut session,
        "assistant",
        &reply,
        Some(AgentCapability::Act),
        now,
    );
    session.updated_at = now;
    let saved = state.domain.save_session(session).await?;

    Ok(AssistantResponse {
        session_id: saved.id,
        capability_used: AgentCapability::Act,
        reply,
        language: saved.language,
        active_workflow: saved.active_workflow,
        workflow_step: saved.workflow_step,
        sources: vec!["Verified Backend API Store".to_string()],
        pending_action: None,
        safety_disclaimer: None,
        data: None,
    })
}

fn detect_language(input: &str, fallback: crate::models::user::LanguageCode) -> crate::models::user::LanguageCode {
    use crate::models::user::LanguageCode;

    if input.chars().any(|c| ('\u{0B80}'..='\u{0BFF}').contains(&c)) {
        return LanguageCode::Ta;
    }
    if input.chars().any(|c| ('\u{0900}'..='\u{097F}').contains(&c)) {
        return LanguageCode::Hi;
    }

    let lower = input.to_ascii_lowercase();
    let tanglish_hits = [
        "vanakkam", "iratham", "venum", "irukka", "epadi", "epdi", "enga", "kedaikum",
        "thevai", "udavi", "sollu", "sollunga", "iruku", "pananum", "enna", "thaanam",
        "maruthuvamanai", "ratham", "eppo", "eppodhu", "panalam", "pannalam",
    ]
    .iter()
    .filter(|w| lower.contains(*w))
    .count();
    if tanglish_hits > 0 {
        return LanguageCode::Ta;
    }

    let hinglish_hits = [
        "namaste", "rakta", "khoon", "chahiye", "kahan", "kaise", "madad", "batao",
        "mil jayega", "hai kya", "karna", "aspatal", "kripya", "aage kya", "kya hai",
        "kab donate", "kab de", "kar sakte",
    ]
    .iter()
    .filter(|w| lower.contains(*w))
    .count();
    if hinglish_hits > 0 {
        return LanguageCode::Hi;
    }

    fallback
}

fn append_turn(
    session: &mut crate::models::domain::ConversationSession,
    role: &str,
    text: &str,
    capability: Option<AgentCapability>,
    at: chrono::DateTime<Utc>,
) {
    session.recent_turns.push(AgentTurn {
        role: role.to_string(),
        text: safety::redact_sensitive_memory(text),
        capability,
        at,
    });
    if session.recent_turns.len() > MAX_RECENT_TURNS {
        let drop_count = session.recent_turns.len() - MAX_RECENT_TURNS;
        session.recent_turns.drain(0..drop_count);
    }
}
