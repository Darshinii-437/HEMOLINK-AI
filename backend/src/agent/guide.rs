use crate::models::domain::ConversationSession;
use crate::models::user::LanguageCode;

struct WorkflowSteps {
    id: &'static str,
    steps_en: &'static [&'static str],
    steps_ta: &'static [&'static str],
    steps_hi: &'static [&'static str],
}

const WORKFLOWS: &[WorkflowSteps] = &[
    WorkflowSteps {
        id: "donor_registration",
        steps_en: &[
            "Step 1/4: Open **Donor Portal** from the sidebar.",
            "Step 2/4: Select your blood group, city, and voluntary availability status (remember: medical eligibility is checked onsite).",
            "Step 3/4: Review and toggle explicit consents for contact, emergency alerts, and optional temporary location sharing.",
            "Step 4/4: Click **Save Donor Profile** — your status is now saved with a freshness timestamp and can be updated anytime.",
        ],
        steps_ta: &[
            "படி 1/4: பக்கவாட்டுப் பட்டியில் **கொடையாளர் மையம்** என்பதைத் திறக்கவும்.",
            "படி 2/4: உங்கள் இரத்த வகை, நகரம் மற்றும் தன்னார்வ தயார்நிலையைத் தேர்ந்தெடுக்கவும்.",
            "படி 3/4: தொடர்பு, அவசர அறிவிப்பு மற்றும் தற்காலிக இருப்பிடப் பகிர்வுக்கான வெளிப்படையான அனுமதிகளை அமைக்கவும்.",
            "படி 4/4: **Save Donor Profile** என்பதைக் கிளிக் செய்து சேமிக்கவும்.",
        ],
        steps_hi: &[
            "चरण 1/4: साइडबार से **रक्तदाता पोर्टल** खोलें।",
            "चरण 2/4: अपना रक्त समूह, शहर और स्वैच्छिक उपलब्धता स्थिति चुनें।",
            "चरण 3/4: संपर्क, आपातकालीन अलर्ट और वैकल्पिक अस्थायी लोकेशन शेयरिंग की सहमति सेट करें।",
            "चरण 4/4: **Save Donor Profile** दबाकर विवरण सहेजें।",
        ],
    },
    WorkflowSteps {
        id: "blood_request",
        steps_en: &[
            "Step 1/4: Open **Emergency Requests** in the sidebar.",
            "Step 2/4: Choose the required blood group, component (e.g., PRBC, Platelets, FFP), unit count, and urgency.",
            "Step 3/4: Enter the verified hospital name, city, and location details, then submit — matching banks and consented donors are checked with freshness labels.",
            "Step 4/4: Track status transitions honestly (`created` → `searching` → `notification_sent` → `response_received` → `confirmed` → `fulfilled`).",
        ],
        steps_ta: &[
            "படி 1/4: **அவசர இரத்தக் கோரிக்கைகள்** பிரிவைத் திறக்கவும்.",
            "படி 2/4: இரத்த வகை, கூறு, தேவைப்படும் அலகுகள் மற்றும் அவசர நிலையைத் தேர்ந்தெடுக்கவும்.",
            "படி 3/4: மருத்துவமனை பெயர், நகரம் மற்றும் இட விவரங்களை உள்ளிட்டு சமர்ப்பிக்கவும்.",
            "படி 4/4: கோரிக்கை நிலையைத் தொடர்ந்து கண்காணிக்கவும்.",
        ],
        steps_hi: &[
            "चरण 1/4: साइडबार से **आपातकालीन अनुरोध** खोलें।",
            "चरण 2/4: आवश्यक रक्त समूह, घटक, यूनिट संख्या और तात्कालिकता चुनें।",
            "चरण 3/4: अस्पताल का नाम, शहर और स्थान विवरण भरकर अनुरोध सबमिट करें।",
            "चरण 4/4: अनुरोध की स्थिति को चरणबद्ध तरीके से ट्रैक करें।",
        ],
    },
    WorkflowSteps {
        id: "inventory_update",
        steps_en: &[
            "Step 1/3: Ensure your **Blood Bank** account is verified by an administrator and open **Blood Inventory (FEFO)**.",
            "Step 2/3: Add each unit with its unique bag code, blood group, component, and collection date (standard shelf-life expiry is suggested if blank; confirm against the physical bag label).",
            "Step 3/3: Reserve, issue, or flag units for review under **Expiry & Wastage**; FEFO automatically orders earliest-expiring stock first.",
        ],
        steps_ta: &[
            "படி 1/3: சரிபார்க்கப்பட்ட **இரத்த வங்கி** கணக்கில் **இரத்த இருப்பு (FEFO)** பிரிவைத் திறக்கவும்.",
            "படி 2/3: தனிப்பட்ட யூனிட் குறியீடு, இரத்த வகை, கூறு மற்றும் சேகரிப்பு தேதியை உள்ளிட்டு சேமிக்கவும்.",
            "படி 3/3: **காலாவதி மற்றும் வீணாக்கம்** அறிக்கையைக் கண்காணித்து FEFO வரிசையில் பயன்படுத்துங்கள்.",
        ],
        steps_hi: &[
            "चरण 1/3: सत्यापित **ब्लड बैंक** खाते से **रक्त भंडार (FEFO)** खोलें।",
            "चरण 2/3: यूनिक यूनिट कोड, रक्त समूह, घटक और संग्रहण तिथि दर्ज करें।",
            "चरण 3/3: **समाप्ति और अपव्यय** अनुभाग में FEFO क्रम से स्टॉक की समीक्षा करें।",
        ],
    },
];

pub fn handle_guide_intent(
    input: &str,
    session: &mut ConversationSession,
    language: LanguageCode,
) -> Option<String> {
    let lower = input.to_ascii_lowercase();
    let is_continue = lower.contains("next step")
        || lower.contains("what next")
        || lower.contains("what should i do next")
        || lower.contains("continue")
        || lower.contains("next enna")
        || lower.contains("aage kya")
        || lower.contains("அடுத்த படி")
        || lower.contains("अगला चरण");

    let target_wf_id = if lower.contains("register as a donor")
        || lower.contains("donor registration")
        || lower.contains("how to register")
        || lower.contains("epadi register")
        || lower.contains("epdi register")
        || lower.contains("kaise register")
        || lower.contains("எப்படி பதிவு")
        || lower.contains("பதிவு செய்வது எப்படி")
        || lower.contains("पंजीकरण कैसे")
    {
        Some("donor_registration")
    } else if lower.contains("how to request")
        || lower.contains("how do i submit a blood request")
        || lower.contains("submit request")
        || (lower.contains("blood request") && lower.contains("how"))
        || lower.contains("கோரிக்கை எப்படி")
        || lower.contains("கோரிக்கை உருவாக்க")
        || lower.contains("अनुरोध कैसे")
    {
        Some("blood_request")
    } else if lower.contains("how to update inventory")
        || lower.contains("add stock")
        || lower.contains("add unit")
        || lower.contains("இருப்பு சேர்க்க")
        || lower.contains("स्टॉक अपडेट")
    {
        Some("inventory_update")
    } else if is_continue {
        session.active_workflow.as_deref()
    } else {
        None
    }?;

    let wf = WORKFLOWS.iter().find(|w| w.id == target_wf_id)?;
    let steps = match language {
        LanguageCode::Ta => wf.steps_ta,
        LanguageCode::Hi => wf.steps_hi,
        LanguageCode::En => wf.steps_en,
    };

    let idx = if is_continue && session.active_workflow.as_deref() == Some(wf.id) {
        ((session.workflow_step as usize) + 1).min(steps.len() - 1)
    } else {
        0
    };

    session.active_workflow = Some(wf.id.to_string());
    session.workflow_step = idx as u32;

    let footer = if idx + 1 < steps.len() {
        match language {
            LanguageCode::Ta => "\n\nஅடுத்த படிக்கு \"அடுத்த படி\" என்று கேளுங்கள்.",
            LanguageCode::Hi => "\n\nआगे बढ़ने के लिए \"अगला चरण\" पूछें।",
            LanguageCode::En => "\n\nSay \"What should I do next?\" when you are ready for the next step.",
        }
    } else {
        match language {
            LanguageCode::Ta => "\n\nஇந்த வழிகாட்டல் முடிந்தது.",
            LanguageCode::Hi => "\n\nयह मार्गदर्शन पूर्ण हुआ।",
            LanguageCode::En => "\n\nYou have reached the final step of this workflow.",
        }
    };

    Some(format!("{}{footer}", steps[idx]))
}
