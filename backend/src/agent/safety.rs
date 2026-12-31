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

fn contains_token_or_phrase(lower: &str, kw: &str) -> bool {
    if kw.contains(' ') {
        lower.contains(kw)
    } else if kw.is_ascii() && kw.len() <= 4 {
        lower
            .split(|c: char| !c.is_alphanumeric())
            .any(|tok| tok == kw)
    } else {
        lower.contains(kw)
    }
}

/// Enforces strict medical, blood-donation, organ-awareness, and HEMO LINK AI scope.
/// Politely refuses non-medical queries (coding, sports, movies, jokes, recipes, politics, trivia, etc.).
pub fn check_non_medical_block(input: &str, language: LanguageCode) -> Option<String> {
    let lower = input.to_ascii_lowercase();

    // Always allow medical, blood donation, organ awareness, and HEMO LINK AI app-related queries.
    let medical_or_app_keywords = [
        "blood", "donate", "donor", "donation", "plasma", "platelet", "prbc", "ffp", "rbc",
        "wbc", "cryo", "hemoglobin", "haemoglobin", "hb", "iron", "anemia", "anaemia", "fefo",
        "expiry", "expire", "unit", "stock", "inventory", "bank", "hospital", "clinic", "icu",
        "transfusion", "cross-match", "crossmatch", "rh", "abo", "o+", "o-", "a+", "a-", "b+",
        "b-", "ab+", "ab-", "organ", "notto", "rotto", "sotto", "thota", "kidney", "liver",
        "cornea", "eye donation", "medical", "health", "doctor", "nurse", "patient", "symptom",
        "fever", "cold", "cough", "flu", "infection", "antibiotic", "dengue", "malaria",
        "typhoid", "vaccine", "vaccination", "medicine", "medication", "tablet", "diabetes",
        "sugar", "bp", "pressure", "hypertension", "pulse", "heart", "thyroid", "pregnant",
        "pregnancy", "period", "menstruation", "breastfeed", "surgery", "tattoo", "piercing",
        "weight", "age", "eligible", "eligibility", "deferral", "recover", "recovery", "rest",
        "hydrate", "water", "meal", "eat", "food", "alcohol", "smoke", "smoking", "sleep",
        "emergency", "request", "urgent", "critical", "ambulance", "108", "104", "112",
        "facility", "facilities", "nearby", "location", "gps", "map", "consent", "privacy",
        "notify", "notification", "profile", "account", "login", "register", "onboarding",
        "hemolink", "bloodlink", "disease", "pain", "headache", "dizzy", "nausea", "vomit",
        "allergy", "asthma", "cancer", "thalassemia", "hemophilia", "sickle", "jaundice",
        "hepatitis", "hiv", "covid", "oxygen", "vitamin", "calcium", "bmi", "injury", "wound",
        "bleed", "bleeding", "clot", "bruise", "faint", "stress", "mental", "therapy", "lab",
        "test", "report", "scan", "xray", "mri", "first aid", "cpr", "burn", "fracture",
        "iratham", "ratham", "thaanam", "maruthuvamanai", "khoon", "rakta", "aspatal",
        "இரத்த", "தான", "மருத்துவ", "காய்ச்சல்", "சளி", "உறுப்பு", "டாட்டூ", "தகுதி",
        "रक्त", "दान", "अस्पताल", "स्वास्थ्य", "बुखार", "डॉक्टर", "हीमोग्लोबिन", "अंग",
    ];
    if medical_or_app_keywords
        .iter()
        .any(|kw| contains_token_or_phrase(&lower, kw))
    {
        return None;
    }

    let off_topic_keywords = [
        "python", "javascript", "typescript", "java", "c++", "golang", "php", "html", "css",
        "sql", "coding", "programming", "debug", "algorithm", "software", "website code",
        "movie", "cinema", "film", "netflix", "actor", "actress", "trailer", "song", "music",
        "lyrics", "singer", "album", "cricket", "ipl", "football", "fifa", "soccer", "nba",
        "tennis", "badminton", "score", "match prediction", "recipe", "cook", "cooking",
        "biryani", "cake", "pizza", "burger", "pasta", "restaurant", "joke", "funny", "meme",
        "riddle", "poem", "poetry", "story", "novel", "horoscope", "astrology", "zodiac",
        "stock market", "share market", "nifty", "sensex", "crypto", "bitcoin", "ethereum",
        "forex", "mutual fund", "loan", "homework", "essay", "algebra", "calculus", "integral",
        "derivative", "geometry", "trigonometry", "weather", "rain forecast", "temperature today",
        "capital of", "president of", "prime minister", "election", "politics", "political",
        "minecraft", "gta", "pubg", "bgmi", "valorant", "fortnite", "playstation", "xbox",
        "iphone", "samsung", "laptop", "mobile price", "amazon", "flipkart", "shopping",
        "flight ticket", "hotel booking", "travel plan", "itinerary", "tourist place",
        "resume", "cover letter", "job interview", "salary", "solve", "factorial",
    ];

    if off_topic_keywords
        .iter()
        .any(|kw| contains_token_or_phrase(&lower, kw))
    {
        return Some(match language {
            LanguageCode::Ta => "நான் இரத்ததானம், மருத்துவ மற்றும் சுகாதாரத் தகவல், உறுப்பு தான விழிப்புணர்வு, மற்றும் HEMO LINK AI சேவை தொடர்பான கேள்விகளுக்கு மட்டுமே பதில் அளிப்பேன். தயவுசெய்து மருத்துவம் அல்லது இரத்ததானம் சார்ந்த கேள்வியைக் கேளுங்கள்.".to_string(),
            LanguageCode::Hi => "मैं केवल रक्तदान, चिकित्सा एवं स्वास्थ्य जानकारी, अंगदान जागरूकता और HEMO LINK AI समन्वय से जुड़े प्रश्नों का उत्तर देता हूँ। कृपया चिकित्सा या रक्तदान संबंधी प्रश्न पूछें।".to_string(),
            LanguageCode::En => "I can only answer medical, health, blood donation, blood bank inventory, organ donation awareness, and HEMO LINK AI coordination questions. Please ask a health- or donation-related question.".to_string(),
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
