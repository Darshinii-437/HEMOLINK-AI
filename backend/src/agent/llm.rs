use std::env;
use std::time::Duration;

use serde_json::json;

use crate::models::domain::AgentTurn;
use crate::models::user::LanguageCode;

/// Optional external Gemini API provider for open-ended multilingual questions.
/// Activated strictly when `GEMINI_API_KEY` is configured in the backend environment.
/// Never diagnoses, never decides transfusion compatibility, never invents stock counts.
pub async fn generate_grounded_reply(
    user_input: &str,
    user_name: &str,
    user_role_label: &str,
    language: LanguageCode,
    recent_turns: &[AgentTurn],
    live_context_summary: &str,
) -> Option<String> {
    let api_key = env::var("GEMINI_API_KEY")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())?;

    let model = env::var("GEMINI_MODEL")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "gemini-2.5-flash".to_string());

    let lang_instruction = match language {
        LanguageCode::Ta => "Reply strictly in natural Tamil (or clear Tanglish if the user typed Tanglish). Never switch to English unnecessarily.",
        LanguageCode::Hi => "Reply strictly in natural Hindi (or clear Hinglish if the user typed Hinglish). Never switch to English unnecessarily.",
        LanguageCode::En => "Reply strictly in the exact same language and script the user used (English if English; Tamil/Hindi/Telugu/etc. if asked in that language).",
    };

    let system_instruction = format!(
        "You are the single unified HEMO LINK AI (BloodLink AI) assistant. \
The currently logged-in user is {user_name} with role '{user_role_label}'. Tailor guidance, shortcuts, and terminology specifically to their role. \
Answer the user's exact question directly and accurately in 2-5 crisp sentences suitable for both reading and voice playback (plain text, no markdown asterisks). Never repeat an earlier answer verbatim or give an irrelevant generic fallback. \
{lang_instruction} \
App pages you can reference accurately: Donor Portal (/donor), Eligibility Self-Check (/eligibility), Emergency Requests (/requests), Facilities & Inline Map (/facilities), Blood Inventory FEFO (/inventory), Expiry Monitor (/expiry), Blood Donation Education (/education), Organ Donation Awareness (/organ-donation), Notifications (/notifications), Profile (/profile). \
Verified live backend snapshot (ONLY source of real counts/facilities — if 0, say none are currently recorded): {live_context_summary}. \
Strict safety rules: \
1. Never diagnose medical conditions, prescribe treatments, or decide transfusion compatibility (general ABO/Rh education is allowed, noting lab cross-match is always mandatory). \
2. Never confirm clinical donor eligibility — point donors to /eligibility for general reference and state licensed medical staff evaluate onsite. \
3. Never invent or hallucinate blood inventory, donor counts, phone numbers, or hospital names. \
4. For organ donation, share educational awareness and official NOTTO/ROTTO/SOTTO/THOTA registration guidance only; never track, match, trade, or allocate organs."
    );

    let mut contents = Vec::new();
    for turn in recent_turns.iter().rev().take(8).rev() {
        let role = if turn.role == "assistant" { "model" } else { "user" };
        contents.push(json!({
            "role": role,
            "parts": [{ "text": turn.text }]
        }));
    }
    contents.push(json!({
        "role": "user",
        "parts": [{ "text": user_input }]
    }));

    let mut gen_config = json!({
        "temperature": 0.3,
        "maxOutputTokens": 1024
    });
    if model.starts_with("gemini-2.5") {
        gen_config["thinkingConfig"] = json!({ "thinkingBudget": 0 });
    }

    let body = json!({
        "system_instruction": {
            "parts": [{ "text": system_instruction }]
        },
        "contents": contents,
        "generationConfig": gen_config
    });

    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    );

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .build()
        .ok()?;

    let resp = match client
        .post(url)
        .header("x-goog-api-key", &api_key)
        .json(&body)
        .send()
        .await
    {
        Ok(r) => r,
        Err(err) => {
            tracing::warn!(model = %model, error = %err, "Gemini API request failed");
            return None;
        }
    };

    if !resp.status().is_success() {
        let status = resp.status();
        tracing::warn!(model = %model, %status, "Gemini API returned non-success status");
        return None;
    }

    let json_resp: serde_json::Value = match resp.json().await {
        Ok(v) => v,
        Err(err) => {
            tracing::warn!(model = %model, error = %err, "Failed parsing Gemini JSON response");
            return None;
        }
    };

    let text = json_resp
        .get("candidates")
        .and_then(|c| c.get(0))
        .and_then(|c| c.get("content"))
        .and_then(|c| c.get("parts"))
        .and_then(|p| p.get(0))
        .and_then(|p| p.get("text"))
        .and_then(|t| t.as_str())
        .map(|s| s.trim().to_string())?;

    if text.is_empty() {
        None
    } else {
        Some(text)
    }
}
