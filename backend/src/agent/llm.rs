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
        LanguageCode::En => "Reply strictly in the same language the user asked in (English if English; match any other language requested).",
    };

    let system_instruction = format!(
        "You are the single unified HEMO LINK AI (BloodLink AI) assistant. \
The currently logged-in user is {user_name} with role '{user_role_label}'. Tailor your guidance, shortcuts, and terminology specifically for their role. \
Answer the user's exact question directly in 2-4 crisp sentences suitable for both reading and voice playback (no markdown asterisks). \
{lang_instruction} \
Strict safety rules: \
1. Never diagnose medical conditions, prescribe treatments, or decide transfusion compatibility. \
2. Never confirm clinical donor eligibility — point donors to the Eligibility Self-Check tool and note licensed medical staff evaluate eligibility onsite. \
3. Never invent or hallucinate blood inventory, donor counts, or facility names. Use ONLY this verified live snapshot: {live_context_summary}. \
4. For organ donation, provide awareness and official NOTTO/ROTTO/SOTTO/THOTA registration guidance only; never track/match/trade/allocate organs."
    );

    let mut contents = Vec::new();
    for turn in recent_turns.iter().rev().take(6).rev() {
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

    let body = json!({
        "system_instruction": {
            "parts": [{ "text": system_instruction }]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 260
        }
    });

    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    );

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(12))
        .build()
        .ok()?;

    let resp = client.post(url).json(&body).send().await.ok()?;
    if !resp.status().is_success() {
        return None;
    }

    let json_resp: serde_json::Value = resp.json().await.ok()?;
    let text = json_resp
        .get("candidates")?
        .get(0)?
        .get("content")?
        .get("parts")?
        .get(0)?
        .get("text")?
        .as_str()?
        .trim()
        .to_string();

    if text.is_empty() {
        None
    } else {
        Some(text)
    }
}
