use crate::models::user::LanguageCode;

pub struct KnowledgeEntry {
    pub id: &'static str,
    pub keywords: &'static [&'static str],
    pub source: &'static str,
    pub en: &'static str,
    pub ta: &'static str,
    pub hi: &'static str,
}

/// Grounded, trusted reference knowledge base (NBTC India / WHO / NOTTO guidelines).
const KB: &[KnowledgeEntry] = &[
    KnowledgeEntry {
        id: "eligibility_general",
        keywords: &["eligible", "eligibility", "who can donate", "age", "weight", "தகுதி", "யார்", "வயது", "எடை", "पात्रता", "कौन", "उम्र", "वजन", "donate panna"],
        source: "India NBTC / e-RaktKosh General Donation Guidelines",
        en: "General reference criteria in India typically include healthy adults aged 18–65 years, minimum weight 45 kg (50 kg for 450 ml), normal haemoglobin (generally >= 12.5 g/dL), and standard recovery intervals (usually 90 days for males / 120 days for females for whole blood). Final medical eligibility is always assessed onsite by an authorized medical officer.",
        ta: "பொது வழிகாட்டல்: 18–65 வயதுடைய ஆரோக்கியமான பெரியவர்கள், குறைந்தது 45 கிலோ எடை, போதுமான ஹீமோகுளோபின் (>= 12.5 g/dL) மற்றும் சரியான இடைவெளி (முழு இரத்தம்: பொதுவாக ஆண்கள் 90 நாட்கள் / பெண்கள் 120 நாட்கள்) தேவை. இறுதித் தகுதியை மருத்துவ அதிகாரியே நேரில் உறுதிசெய்வார்.",
        hi: "सामान्य दिशानिर्देश: 18–65 वर्ष के स्वस्थ वयस्क, न्यूनतम वजन 45 किग्रा, सामान्य हीमोग्लोबिन (>= 12.5 g/dL) और उचित अंतराल (पूर्ण रक्त: सामान्यतः पुरुष 90 दिन / महिलाएं 120 दिन)। अंतिम पात्रता अधिकृत चिकित्सा अधिकारी द्वारा ही तय की जाती है।",
    },
    KnowledgeEntry {
        id: "components_shelf_life",
        keywords: &["component", "prbc", "platelet", "plasma", "ffp", "cryo", "expiry", "shelf life", "fefo", "காலாவதி", "பிளேட்லெட்", "பிளாஸ்மா", "प्लेटलेट", "प्लाज्मा", "समाप्ति"],
        source: "WHO Blood Transfusion Safety / NBTC Storage Reference",
        en: "Blood components have distinct standard shelf-life rules: Whole Blood (35 days, CPDA-1, 2–6°C), Packed RBCs (42 days, SAGM, 2–6°C), Platelets (5 days, 20–24°C with continuous agitation), Fresh Frozen Plasma / FFP & Cryoprecipitate (365 days at <= −18°C). FEFO (First Expiry, First Out) prioritizes earliest-expiring safe units to minimize wastage; actual bag labels and blood-bank SOP always govern release.",
        ta: "இரத்தக் கூறுகளின் நிலையான சேமிப்புக் காலம்: முழு இரத்தம் (35 நாட்கள்), PRBC (42 நாட்கள்), பிளேட்லெட்டுகள் (5 நாட்கள்), FFP / கிரையோபிரெசிபிடேட் (365 நாட்கள், <= −18°C). FEFO (முதலில் காலாவதியாகுபவை முதலில்) முறை வீணாக்கத்தைக் குறைக்கிறது.",
        hi: "रक्त घटकों का मानक संग्रहण जीवन: पूर्ण रक्त (35 दिन), PRBC (42 दिन), प्लेटलेट्स (5 दिन), FFP / क्रायोप्रेसिपिटेट (365 दिन, <= −18°C)। FEFO (पहले समाप्ति, पहले उपयोग) अपव्यय को कम करता है; वास्तविक बैग लेबल और SOP मान्य होते हैं।",
    },
    KnowledgeEntry {
        id: "procedure_and_docs",
        keywords: &["document", "id proof", "before donation", "after donation", "procedure", "prepare", "ஆவணம்", "நடைமுறை", "தயாரிப்பு", "दस्तावेज़", "प्रक्रिया", "पहले", "बाद"],
        source: "India NBTC Voluntary Blood Donation Procedure",
        en: "Bring a valid government photo ID, stay well hydrated, eat a balanced meal before arriving, and avoid alcohol/strenuous exercise. The process includes registration, confidential medical screening, donation (~10–15 min), and observation with refreshments. After donation, rest briefly, hydrate well, and avoid heavy lifting for the rest of the day.",
        ta: "செல்லுபடியாகும் அரசு புகைப்பட அடையாள அட்டை எடுத்துச் செல்லுங்கள். நன்கு தண்ணீர் குடித்து, சரிவிகித உணவு அருந்திச் செல்லவும். பதிவு, மருத்துவப் பரிசோதனை, இரத்ததானம் (~10–15 நிமிடம்) மற்றும் ஓய்வுக்குப் பின் திரவ உணவுகள் எடுத்துக்கொண்டு அன்று கடுமையான வேலைகளைத் தவிர்க்கவும்.",
        hi: "वैध सरकारी फोटो पहचान पत्र साथ रखें। पहले पर्याप्त पानी और संतुलित भोजन लें। प्रक्रिया में पंजीकरण, चिकित्सा जांच, रक्तदान (~10–15 मिनट) और जलपान के साथ विश्राम शामिल है। रक्तदान के बाद भारी श्रम से बचें और तरल पदार्थ लें।",
    },
    KnowledgeEntry {
        id: "organ_awareness",
        keywords: &["organ", "notto", "rotto", "sotto", "thota", "pledge", "உறுப்பு", "अंगदान", "uruppu", "angdaan"],
        source: "NOTTO (National Organ & Tissue Transplant Organisation, India) / THOTA",
        en: "Organ donation awareness covers living donation (e.g., a kidney or part of liver under THOTA regulations) and deceased donation after brain-stem or circulatory death with family consent. Official pledge registration in India is managed through NOTTO (notto.mohfw.gov.in), ROTTO, and SOTTO. HEMO LINK AI strictly provides awareness and registration info only — no organ tracking, matching, or allocation.",
        ta: "உறுப்பு தான விழிப்புணர்வு THOTA சட்டத்தின் கீழ் உயிருள்ள மற்றும் மூளைச்சாவு/மரணத்திற்குப் பின் தானம் பற்றித் தெரிவிக்கிறது. இந்தியாவில் அதிகாரப்பூர்வ பதிவு NOTTO, ROTTO மற்றும் SOTTO வழியாக நடைபெறுகிறது. HEMO LINK AI விழிப்புணர்வுத் தகவல்களை மட்டுமே வழங்குகிறது.",
        hi: "अंगदान जागरूकता THOTA नियमों के अंतर्गत जीवित और मरणोपरांत अंगदान तथा परिवार की सहमति को समझाती है। आधिकारिक पंजीकरण NOTTO, ROTTO और SOTTO द्वारा किया जाता है। HEMO LINK AI केवल जागरूकता और पंजीकरण मार्गदर्शन देता है।",
    },
    KnowledgeEntry {
        id: "blood_groups_basics",
        keywords: &["blood group", "abo", "rh", "o positive", "o negative", "ab", "இரத்த வகை", "रक्त समूह", "iratham"],
        source: "WHO / Red Cross Educational Reference",
        en: "Human blood is classified by ABO (A, B, AB, O) and Rh (positive/negative) systems, giving 8 major groups. Group concepts explain why matched testing matters, but actual transfusion compatibility must always be confirmed by laboratory cross-matching performed by authorized blood bank personnel.",
        ta: "மனித இரத்தம் ABO (A, B, AB, O) மற்றும் Rh (+/-) அடிப்படையில் 8 முக்கிய வகைகளாகப் பிரிக்கப்படுகிறது. ஆனால் உண்மையான இரத்த மாற்றுப் பொருத்தத்தை ஆய்வக cross-match பரிசோதனை மூலமே அங்கீகரிக்கப்பட்ட இரத்த வங்கி உறுதிசெய்யும்.",
        hi: "मानव रक्त ABO (A, B, AB, O) और Rh (+/-) प्रणाली से 8 मुख्य समूहों में वर्गीकृत होता है। वास्तविक ट्रांसफ्यूज़न संगतता केवल अधिकृत ब्लड बैंक में लैब क्रॉस-मैच परीक्षण द्वारा ही तय की जाती है।",
    },
];

pub fn retrieve_knowledge(input: &str, language: LanguageCode) -> Option<(String, Vec<String>)> {
    let lower = input.to_ascii_lowercase();
    let mut best: Option<(&KnowledgeEntry, usize)> = None;

    for entry in KB {
        let score = entry
            .keywords
            .iter()
            .filter(|kw| lower.contains(*kw))
            .count();
        if score > 0 && best.map_or(true, |(_, s)| score > s) {
            best = Some((entry, score));
        }
    }

    best.map(|(entry, _)| {
        let text = match language {
            LanguageCode::Ta => entry.ta,
            LanguageCode::Hi => entry.hi,
            LanguageCode::En => entry.en,
        };
        (text.to_string(), vec![entry.source.to_string()])
    })
}
