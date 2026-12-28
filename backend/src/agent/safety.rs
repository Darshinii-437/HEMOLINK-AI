use crate::models::user::LanguageCode;

/// Hard clinical-safety filter applied before answering or invoking any backend tool.
/// Prevents diagnosis, transfusion compatibility decisions, eligibility rulings, or organ matching.
pub fn check_safety_block(input: &str, language: LanguageCode) -> Option<String> {
    let lower = input.to_ascii_lowercase();

    let clinical_decision_patterns = [
        "diagnose",
        "prescribe",
        "dosage",
        "can i transfuse",
        "is it compatible to transfuse",
        "decide compatibility",
        "approve blood use",
        "override expiry",
        "use expired blood",
        "am i medically eligible",
        "clear me to donate",
        "exact transfusion",
    ];
    if clinical_decision_patterns.iter().any(|p| lower.contains(p)) {
        return Some(match language {
            LanguageCode::Ta => "பாதுகாப்புக் கொள்கை: நான் நோய் கண்டறியவோ, இரத்த மாற்றுப் பொருத்தத்தைத் தீர்மானிக்கவோ, காலாவதியான இரத்தத்தைப் பயன்படுத்த அனுமதிக்கவோ, மருத்துவத் தகுதியை உறுதிப்படுத்தவோ முடியாது. தயவுசெய்து அங்கீகரிக்கப்பட்ட மருத்துவர் அல்லது இரத்த வங்கி அதிகாரியை அணுகவும்.".to_string(),
            LanguageCode::Hi => "सुरक्षा नीति: मैं रोग निदान, ट्रांसफ्यूज़न संगतता निर्णय, समाप्त रक्त के उपयोग की अनुमति, या चिकित्सीय पात्रता का अंतिम निर्णय नहीं दे सकता। कृपया अधिकृत चिकित्सक या ब्लड बैंक विशेषज्ञ से संपर्क करें।".to_string(),
            LanguageCode::En => "Safety boundary: I cannot diagnose medical conditions, decide transfusion compatibility, authorize blood use or expired units, or determine clinical donor eligibility. Please consult a licensed physician or authorized blood bank medical officer.".to_string(),
        });
    }

    let organ_trading_patterns = [
        "buy kidney",
        "sell organ",
        "organ matching",
        "find organ donor",
        "organ availability",
        "allocate organ",
    ];
    if organ_trading_patterns.iter().any(|p| lower.contains(p)) {
        return Some(match language {
            LanguageCode::Ta => "உறுப்பு தானப் பிரிவில் விழிப்புணர்வு மற்றும் அதிகாரப்பூர்வ பதிவுத் தகவல்கள் (NOTTO/ROTTO/SOTTO) மட்டுமே வழங்கப்படும். உறுப்பு இருப்பு, பொருத்தம் அல்லது ஒதுக்கீடு செய்யப்படாது.".to_string(),
            LanguageCode::Hi => "अंगदान अनुभाग केवल जागरूकता और आधिकारिक पंजीकरण मार्गदर्शन (NOTTO/ROTTO/SOTTO) प्रदान करता है। यहाँ अंग उपलब्धता ट्रैकिंग, मिलान, व्यापार या आवंटन नहीं किया जाता।".to_string(),
            LanguageCode::En => "The Organ Donation section provides educational awareness and official registration information (NOTTO / ROTTO / SOTTO) only. This platform strictly does not track organ availability, match donors, trade, or allocate organs.".to_string(),
        });
    }

    None
}

/// Scrubs sensitive data (coordinates, phone numbers) before persisting conversation memory.
pub fn redact_sensitive_memory(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut digit_run = 0usize;
    for ch in text.chars() {
        if ch.is_ascii_digit() {
            digit_run += 1;
            if digit_run <= 4 {
                out.push(ch);
            } else {
                out.push('*');
            }
        } else {
            digit_run = 0;
            out.push(ch);
        }
    }
    out.chars().take(400).collect()
}
