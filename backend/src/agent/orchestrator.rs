use chrono::Utc;
use uuid::Uuid;

use crate::agent::{act, guide, safety, understand};
use crate::error::AppError;
use crate::models::domain::{
    AgentCapability, AgentToolLog, AgentTurn, AssistantConfirmRequest, AssistantMessageRequest,
    AssistantResponse,
};
use crate::models::user::{LanguageCode, UserRecord};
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

    // 4. UNDERSTAND capability (grounded multilingual RAG knowledge base)
    let (reply, sources) = match understand::retrieve_knowledge(input, language) {
        Some((text, src)) => (text, src),
        None => {
            let msg = match language {
                LanguageCode::Ta => "நான் இரத்ததான வழிகாட்டுதல்கள், இரத்தக் கூறுகள் மற்றும் FEFO காலாவதி விதிகள், படிப்படியான பதிவு/கோரிக்கை வழிகாட்டல், சரிபார்க்கப்பட்ட இரத்த இருப்பு & மருத்துவமனைத் தேடல், மற்றும் உங்கள் உறுதிப்படுத்தலுடன் கோரிக்கை உருவாக்க உதவ முடியும். உங்களுக்கு என்ன உதவி வேண்டும்?",
                LanguageCode::Hi => "मैं रक्तदान दिशानिर्देश, रक्त घटक और FEFO समाप्ति नियम, चरण-दर-चरण पंजीकरण/अनुरोध मार्गदर्शन, सत्यापित रक्त भंडार व अस्पताल खोज, और आपकी पुष्टि के साथ अनुरोध बनाने में मदद कर सकता हूँ। मैं आपकी क्या सहायता करूँ?",
                LanguageCode::En => "I can help you with blood donation guidelines, component shelf-life & FEFO rules, step-by-step registration/request guidance, checking verified inventory/facilities, or drafting a blood request with your confirmation. How can I assist you?",
            };
            (msg.to_string(), vec!["HEMO LINK AI Unified Assistant".to_string()])
        }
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
        data: None,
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
        "maruthuvamanai", "ratham",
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
