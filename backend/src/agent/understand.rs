use crate::models::user::{LanguageCode, UserRole};

pub struct KnowledgeEntry {
    pub id: &'static str,
    pub keywords: &'static [&'static str],
    pub source: &'static str,
    pub en: &'static str,
    pub ta: &'static str,
    pub hi: &'static str,
}

/// Concise, voice-friendly, grounded knowledge base (India NBTC / WHO / NOTTO / HEMO LINK AI Guide).
const KB: &[KnowledgeEntry] = &[
    KnowledgeEntry {
        id: "greeting",
        keywords: &["hi", "hello", "hey", "good morning", "good evening", "good afternoon", "vanakkam", "namaste", "வணக்கம்", "नमस्ते", "हाय", "हेलो"],
        source: "HEMO LINK AI Assistant",
        en: "Hello! Ask me about blood donation, eligibility guidelines, tattoos or fever deferrals, blood components, FEFO expiry tracking, emergency requests, nearby banks, or organ donation awareness.",
        ta: "வணக்கம்! இரத்ததானம், தகுதி விதிகள், இரத்தக் கூறுகள், FEFO காலாவதி, அவசரக் கோரிக்கை, அருகிலுள்ள வங்கிகள் அல்லது உறுப்பு தான விழிப்புணர்வு பற்றி என்ன வேண்டுமானாலும் கேளுங்கள்.",
        hi: "नमस्ते! रक्तदान, पात्रता नियम, रक्त घटक, FEFO समाप्ति, आपातकालीन अनुरोध, निकटतम बैंक या अंगदान जागरूकता के बारे में कुछ भी पूछें।",
    },
    KnowledgeEntry {
        id: "thanks_bye",
        keywords: &["thank", "thanks", "thx", "bye", "ok", "okay", "nandri", "dhanyavad", "நன்றி", "धन्यवाद"],
        source: "HEMO LINK AI Assistant",
        en: "You're welcome! Let me know anytime you need help finding blood banks, checking donation info, or coordinating a request.",
        ta: "மகிழ்ச்சி! இரத்த வங்கித் தேடல், தான வழிகாட்டுதல் அல்லது கோரிக்கை உதவி தேவைப்படும்போது எப்போது வேண்டுமானாலும் கேளுங்கள்.",
        hi: "आपका स्वागत है! जब भी रक्तदान जानकारी, ब्लड बैंक या अनुरोध सहायता चाहिए हो, बेझिझक पूछें।",
    },
    KnowledgeEntry {
        id: "identity",
        keywords: &["who are you", "what can you do", "help me", "about this app", "what is hemolink", "what is bloodlink", "nee yaaru", "kaun ho", "உதவி", "मदद"],
        source: "HEMO LINK AI Assistant",
        en: "I am the unified HEMO LINK AI assistant. I answer blood donation questions, guide you step-by-step through donor/request/inventory workflows, and check verified backend stock or facilities with your confirmation.",
        ta: "நான் HEMO LINK AI உதவியாளர். இரத்ததானக் கேள்விகளுக்குப் பதில் அளிக்கிறேன், பதிவு மற்றும் கோரிக்கை படிகளுக்கு வழிகாட்டுகிறேன், உங்கள் அனுமதியுடன் சரிபார்க்கப்பட்ட இருப்பையும் வங்கிகளையும் பார்க்கிறேன்.",
        hi: "मैं HEMO LINK AI का एकीकृत सहायक हूँ। मैं रक्तदान के प्रश्नों का उत्तर देता हूँ, पंजीकरण/अनुरोध में मार्गदर्शन करता हूँ, और आपकी पुष्टि से सत्यापित स्टॉक की जांच करता हूँ।",
    },
    KnowledgeEntry {
        id: "hemoglobin_anemia",
        keywords: &["hemoglobin", "haemoglobin", "hb", "anemia", "iron", "low hb", "ஹீமோகுளோபின்", "இரத்த சோகை", "हीमोग्लोबिन", "एनीमिया"],
        source: "India NBTC Voluntary Donation Guidelines",
        en: "For whole blood donation in India, haemoglobin is generally expected to be at least 12.5 g/dL, checked onsite before donation. Iron-rich foods like spinach, lentils, jaggery, dates, and vitamin C help maintain healthy levels over time.",
        ta: "இந்தியாவில் முழு இரத்ததானத்திற்கு ஹீமோகுளோபின் பொதுவாக குறைந்தது 12.5 g/dL இருக்க வேண்டும்; இது மையத்தில் நேரில் பரிசோதிக்கப்படும். கீரை, பருப்பு, பேரீச்சை, வெல்லம் போன்ற இரும்புச்சத்து உணவுகள் உதவும்.",
        hi: "भारत में पूर्ण रक्तदान के लिए हीमोग्लोबिन सामान्यतः कम से कम 12.5 g/dL होना चाहिए, जिसकी जांच केंद्र पर की जाती है। पालक, दाल, गुड़, खजूर और विटामिन C स्तर बनाए रखने में मदद करते हैं।",
    },
    KnowledgeEntry {
        id: "tattoo_piercing",
        keywords: &["tattoo", "piercing", "ear piercing", "body art", "டாட்டூ", "பச்சை குத்து", "टैटू", "पियर्सिंग"],
        source: "India NBTC Deferral Reference",
        en: "After getting a tattoo or body piercing, standard Indian blood-bank guidelines typically advise waiting 6 to 12 months before donating whole blood to rule out infection risk. Always confirm the exact deferral period with the blood bank medical officer.",
        ta: "டாட்டூ அல்லது துளையிடலுக்குப் (piercing) பிறகு, தொற்று அபாயத்தைத் தவிர்க்க பொதுவாக 6 முதல் 12 மாதங்கள் காத்திருக்க அறிவுறுத்தப்படுகிறது. சரியான காலத்தை இரத்த வங்கி மருத்துவ அதிகாரியிடம் உறுதிசெய்யவும்.",
        hi: "टैटू या पियर्सिंग के बाद संक्रमण जोखिम से बचाव के लिए सामान्यतः 6 से 12 महीने प्रतीक्षा करने की सलाह दी जाती है। सटीक अवधि ब्लड बैंक के चिकित्सा अधिकारी से पुष्टि करें।",
    },
    KnowledgeEntry {
        id: "fever_cold_infection",
        keywords: &["fever", "cold", "cough", "flu", "sick", "infection", "antibiotic", "dengue", "malaria", "காய்ச்சல்", "சளி", "बुखार", "जुकाम", "सर्दी", "डेंगू"],
        source: "WHO / NBTC Deferral Reference",
        en: "Do not donate while having a fever, cold, cough, or active infection. Wait until you have completely recovered and completed antibiotics (often 7–14 days for minor illness; longer for malaria or dengue, typically 3–6 months — confirm onsite).",
        ta: "காய்ச்சல், சளி, இருமல் அல்லது தொற்று இருக்கும்போது இரத்ததானம் செய்ய வேண்டாம். முழுமையாகக் குணமடைந்து மருந்துகள் முடித்த பின் காத்திருக்கவும் (மலேரியா/டெங்கு என்றால் இன்னும் அதிக காலம் தேவை; மருத்துவ அதிகாரியிடம் சரிபார்க்கவும்).",
        hi: "बुखार, सर्दी, खांसी या सक्रिय संक्रमण के दौरान रक्तदान न करें। पूरी तरह ठीक होने और एंटीबायोटिक खत्म होने तक प्रतीक्षा करें (मलेरिया/डेंगू में अधिक समय — केंद्र पर पुष्टि करें)।",
    },
    KnowledgeEntry {
        id: "vaccine_medication",
        keywords: &["vaccine", "vaccination", "covid", "tablet", "medicine", "medication", "painkiller", "aspirin", "தடுப்பூசி", "மருந்து", "टीका", "वैक्सीन", "दवा"],
        source: "India NBTC Donation Reference",
        en: "Deferral periods depend on the specific vaccine or medicine. For example, many routine or inactivated vaccines involve a short wait (often 14 days), while live vaccines or blood-affecting drugs need longer waits. Bring your medicine list for onsite medical officer review.",
        ta: "காத்திருப்பு காலம் தடுப்பூசி அல்லது மருந்தின் வகையைப் பொறுத்தது (சில தடுப்பூசிகளுக்கு 14 நாட்கள்; சில மருந்துகளுக்கு அதிக காலம்). உங்கள் மருந்து விவரங்களை மருத்துவ அதிகாரியிடம் தெரிவிக்கவும்.",
        hi: "प्रतीक्षा अवधि टीके या दवा के प्रकार पर निर्भर करती है। कई नियमित टीकों में लगभग 14 दिन का अंतराल होता है। केंद्र पर जांच के समय अपनी दवाओं की जानकारी जरूर दें।",
    },
    KnowledgeEntry {
        id: "chronic_conditions",
        keywords: &["diabetes", "sugar", "blood pressure", "bp", "hypertension", "thyroid", "heart", "சர்க்கரை", "இரத்த அழுத்தம்", "मधुमेह", "शुगर", "बीपी"],
        source: "India NBTC General Screening Reference",
        en: "People with well-controlled blood pressure or diabetes managed by diet or oral tablets may sometimes be considered, while insulin-dependent diabetes or unstable heart conditions are typically deferred. Final approval always belongs to the examining medical officer.",
        ta: "கட்டுப்பாட்டில் உள்ள இரத்த அழுத்தம் அல்லது மாத்திரையால் கட்டுப்படும் சர்க்கரை நோய் உள்ளவர்கள் சில நேரங்களில் பரிசீலிக்கப்படலாம்; ஆனால் இன்சுலின் அல்லது தீவிர இதயப் பிரச்சினை இருந்தால் பொதுவாக தவிர்க்கப்படும். இறுதி முடிவை மருத்துவரே எடுப்பார்.",
        hi: "नियंत्रित बीपी या गोली से नियंत्रित मधुमेह में कभी-कभी अनुमति मिल सकती है, जबकि इंसुलिन या अस्थिर हृदय स्थिति में सामान्यतः रोक होती है। अंतिम निर्णय चिकित्सा अधिकारी ही लेते हैं।",
    },
    KnowledgeEntry {
        id: "women_donation",
        keywords: &["period", "menstruation", "pregnant", "pregnancy", "breastfeeding", "female", "women", "மாதவிடாய்", "கர்ப்பம்", "पीरियड", "गर्भावस्था"],
        source: "WHO / NBTC Screening Reference",
        en: "Women should not donate during pregnancy or early postpartum/breastfeeding (commonly deferred 6–12 months after delivery). During menstruation, donation may be possible if feeling completely well with adequate haemoglobin, evaluated onsite.",
        ta: "கர்ப்ப காலத்திலும் பிரசவத்திற்குப் பிந்தைய 6–12 மாதங்களுக்கும் இரத்ததானம் செய்யக் கூடாது. மாதவிடாய் நாட்களில் நலமாகவும் போதுமான ஹீமோகுளோபினுடனும் இருந்தால் மருத்துவ அதிகாரி மதிப்பிடுவார்.",
        hi: "गर्भावस्था और प्रसव के बाद सामान्यतः 6–12 महीने तक रक्तदान नहीं किया जाता। पीरियड के दौरान यदि आप पूरी तरह स्वस्थ हैं और हीमोग्लोबिन ठीक है, तो केंद्र पर डॉक्टर मूल्यांकन करेंगे।",
    },
    KnowledgeEntry {
        id: "interval_frequency",
        keywords: &[
            "when to donate", "when can i donate", "when should i donate", "when i can donate",
            "when to give blood", "best time to donate", "right time to donate",
            "how often", "frequency", "interval", "donate again", "next time",
            "next donation", "gap", "90 days", "120 days", "3 months", "4 months",
            "eppo", "eppodhu", "எப்போது", "எத்தனை நாள்", "இடைவெளி",
            "kab", "कितने दिन", "कब दान", "कब दे", "दोबारा",
        ],
        source: "India NBTC Voluntary Donation Guidelines",
        en: "You can donate whole blood whenever you are healthy, well-rested, fed, and meet general eligibility (18–65 yrs, ≥ 45 kg, Hb ≥ 12.5 g/dL). After a previous whole blood donation in India, wait at least 90 days (males) or 120 days (females) before donating again — or check your readiness on the Eligibility Self-Check page (/eligibility). Avoid donating while sick, fasting, or immediately after alcohol, tattoos, or surgery.",
        ta: "நீங்கள் ஆரோக்கியமாகவும், நல்ல ஓய்வு மற்றும் உணவுடன், பொதுத் தகுதிகளுக்கு (18–65 வயது, ≥ 45 கிலோ, Hb ≥ 12.5 g/dL) பொருந்தும்போதும் எப்போது வேண்டுமானாலும் இரத்ததானம் செய்யலாம். முந்தைய தானத்திற்குப் பிறகு ஆண்கள் குறைந்தது 90 நாட்களும், பெண்கள் 120 நாட்களும் காத்திருக்க வேண்டும். /eligibility பக்கத்தில் சுய-சரிபார்ப்பு செய்யலாம்.",
        hi: "जब आप स्वस्थ हों, भोजन व पर्याप्त आराम के साथ हों और सामान्य पात्रता (18–65 वर्ष, ≥ 45 किग्रा, Hb ≥ 12.5 g/dL) पूरी करें, तब आप रक्तदान कर सकते हैं। पिछले पूर्ण रक्तदान के बाद पुरुषों को कम से कम 90 दिन और महिलाओं को 120 दिन प्रतीक्षा करनी चाहिए। आप /eligibility पर सेल्फ-चेक भी कर सकते हैं।",
    },
    KnowledgeEntry {
        id: "volume_duration",
        keywords: &["how much blood", "how long", "minutes", "350", "450", "ml", "time taken", "duration", "எவ்வளவு", "நேரம்", "कितना खून", "कितना समय"],
        source: "NBTC / Red Cross Reference",
        en: "A standard donation collects 350 ml (weight >= 45 kg) or 450 ml (weight >= 50 kg), which is less than 10% of adult blood volume. The needle time is about 8–12 minutes; plan 45–60 minutes total including screening and rest.",
        ta: "ஒரு சாதாரண தானத்தில் 350 மி.லி. (எடை ≥ 45 கிலோ) அல்லது 450 மி.லி. (எடை ≥ 50 கிலோ) சேகரிக்கப்படும். சேகரிப்பு நேரம் சுமார் 8–12 நிமிடம்; மொத்தமாக 45–60 நிமிடம் ஒதுக்கவும்.",
        hi: "एक सामान्य दान में 350 मि.ली. (वजन ≥ 45 किग्रा) या 450 मि.ली. (वजन ≥ 50 किग्रा) रक्त लिया जाता है। संग्रह में लगभग 8–12 मिनट और पूरी प्रक्रिया में 45–60 मिनट लगते हैं।",
    },
    KnowledgeEntry {
        id: "food_hydration",
        keywords: &[
            "eat", "food", "meal", "drink", "water", "hydrate", "breakfast", "lunch",
            "fasting", "empty stomach", "coffee", "tea", "alcohol", "smoke", "smoking",
            "sleep", "before donation", "before donating", "what to eat", "what should i eat",
            "சாப்பிட", "தண்ணீர்", "உணவு", "खाना", "पानी", "भोजन", "खाली पेट",
        ],
        source: "NBTC Before & After Care",
        en: "Never donate on an empty stomach. Eat a light, low-fat meal 2–3 hours prior, drink plenty of water (500 ml before arriving), get good sleep, and avoid alcohol for 24 hours before donation.",
        ta: "வெறும் வயிற்றில் இரத்ததானம் செய்ய வேண்டாம். 2–3 மணி நேரத்திற்கு முன் சத்தான உணவு அருந்தி, நன்கு தண்ணீர் குடித்து, 24 மணி நேரம் மதுவைத் தவிர்க்கவும்.",
        hi: "खाली पेट रक्तदान न करें। 2–3 घंटे पहले हल्का संतुलित भोजन लें, खूब पानी पिएं, अच्छी नींद लें और 24 घंटे पहले शराब से बचें।",
    },
    KnowledgeEntry {
        id: "aftercare_exercise",
        keywords: &[
            "after donation", "after donating", "recovery", "recover", "exercise", "gym",
            "workout", "drive", "driving", "dizzy", "faint", "weak", "rest", "bandage",
            "aftercare", "after care", "take care", "self care", "travel", "swim", "heavy lifting", "உடற்பயிற்சி", "தலைசுற்றல்", "ஓய்வு",
            "व्यायाम", "चक्कर", "आराम",
        ],
        source: "NBTC After-Donation Care",
        en: "After donating, rest 10–15 minutes with refreshments, keep the bandage dry for several hours, drink extra fluids, and avoid heavy lifting, gym workouts, or smoking for the rest of the day. If dizzy, sit or lie down immediately and inform staff.",
        ta: "தானத்திற்குப் பின் 10–15 நிமிடம் ஓய்வெடுத்து பானம் அருந்துங்கள். அன்று கனமான வேலை, ஜிம் அல்லது புகைபிடிப்பதைத் தவிர்க்கவும். தலைசுற்றல் வந்தால் உடனடியாக அமர்ந்து ஊழியர்களிடம் தெரிவிக்கவும்.",
        hi: "रक्तदान के बाद 10–15 मिनट विश्राम और जलपान लें। उस दिन भारी वजन, जिम और धूम्रपान से बचें। चक्कर आने पर तुरंत बैठ जाएँ या लेट जाएँ और स्टाफ को बताएँ।",
    },
    KnowledgeEntry {
        id: "surgery_transfusion",
        keywords: &[
            "surgery", "operation", "transfusion", "hospitalized", "dental", "tooth",
            "stitch", "endoscopy", "அறுவை", "ஆபரேஷன்", "सर्जरी", "ऑपरेशन",
        ],
        source: "India NBTC Deferral Reference",
        en: "After major surgery or receiving a blood transfusion, standard Indian guidelines typically require waiting 6–12 months before donating. Minor dental procedures usually have a shorter wait (24 hours to 1 month depending on antibiotics). Confirm exact timing with the blood bank medical officer.",
        ta: "பெரிய அறுவை சிகிச்சை அல்லது இரத்த மாற்றத்திற்குப் பிறகு பொதுவாக 6–12 மாதங்கள் காத்திருக்க வேண்டும். சிறிய பல் சிகிச்சைக்கு குறுகிய காலம் போதுமானது; மருத்துவ அதிகாரியிடம் உறுதிசெய்யவும்.",
        hi: "बड़ी सर्जरी या ब्लड ट्रांसफ्यूज़न के बाद सामान्यतः 6–12 महीने प्रतीक्षा आवश्यक होती है। छोटे डेंटल उपचार में अंतराल कम हो सकता है — केंद्र के चिकित्सा अधिकारी से पुष्टि करें।",
    },
    KnowledgeEntry {
        id: "why_donate_benefits",
        keywords: &[
            "why donate", "benefit", "benefits", "advantage", "good for health",
            "save life", "first time", "nervous", "scared", "pain", "painful", "hurt",
            "side effect", "side effects", "வலி", "பயன்", "நன்மை", "दर्द", "फायदे", "लाभ",
        ],
        source: "WHO / Red Cross Voluntary Donation Reference",
        en: "One whole blood donation can help save up to three lives through separated components (PRBC, platelets, plasma). For most healthy donors it causes only a quick pinch when the needle goes in, and your body replenishes fluid within 24–48 hours and red cells over several weeks.",
        ta: "ஒரு முழு இரத்ததானம் PRBC, பிளேட்லெட், பிளாஸ்மா என மூன்று பேருக்கு உதவக்கூடும். ஊசி குத்தும்போது ஒரு சிறிய வலி மட்டுமே இருக்கும்; 24–48 மணி நேரத்தில் திரவ அளவு மீண்டும் இயல்புக்கு வரும்.",
        hi: "एक पूर्ण रक्तदान से तीन लोगों की जान बचाने में मदद मिल सकती है (PRBC, प्लेटलेट्स, प्लाज्मा)। सुई लगते समय हल्की चुभन ही होती है और 24–48 घंटों में तरल मात्रा सामान्य हो जाती है।",
    },
    KnowledgeEntry {
        id: "where_to_donate",
        keywords: &[
            "where to donate", "where can i donate", "donation center", "donation camp",
            "blood camp", "blood bank near", "nearest bank", "enga donate", "kahan donate",
            "எங்கே தானம்", "कहाँ दान",
        ],
        source: "HEMO LINK AI Facilities Discovery",
        en: "You can donate at any licensed government or registered blood bank or authorized donation camp. Open the Facilities & Map page (/facilities) and click 'Use My Live Location' to view nearby blood banks & hospitals right on the page — call ahead to confirm donation hours.",
        ta: "உரிமம் பெற்ற அரசு அல்லது பதிவு செய்யப்பட்ட இரத்த வங்கிகள் மற்றும் முகாம்களில் தானம் செய்யலாம். /facilities பக்கத்தில் 'Use My Live Location' கிளிக் செய்து அருகிலுள்ள மையங்களைப் பாருங்கள்.",
        hi: "आप किसी भी लाइसेंस प्राप्त सरकारी या पंजीकृत ब्लड बैंक या अधिकृत शिविर में दान कर सकते हैं। /facilities पेज पर 'Use My Live Location' से निकटतम केंद्र देखें।",
    },
    KnowledgeEntry {
        id: "safety_needles",
        keywords: &["safe", "safety", "needle", "reuse", "hiv", "hepatitis", "infection risk", "test", "screen", "பாதுகாப்பு", "ஊசி", "सुरक्षित", "सुई"],
        source: "WHO Blood Safety Reference",
        en: "Donating blood at a licensed blood bank is very safe — every donor gets a brand-new, sterile, single-use needle and bag kit that is discarded after use. Every collected unit is screened for transfusion-transmissible infections before release.",
        ta: "உரிமம் பெற்ற இரத்த வங்கியில் தானம் செய்வது மிகவும் பாதுகாப்பானது — ஒவ்வொருவருக்கும் புதிய ஒருமுறை பயன்படுத்தும் ஊசி மட்டுமே பயன்படுத்தப்படும். சேகரிக்கப்பட்ட இரத்தம் அனைத்து தொற்று பரிசோதனைகளுக்கும் உட்படுத்தப்படும்.",
        hi: "लाइसेंस प्राप्त ब्लड बैंक में रक्तदान पूरी तरह सुरक्षित है — हर बार नई, स्टेराइल और एकल-उपयोग सुई का उपयोग होता है। जारी करने से पहले हर यूनिट की संक्रमण जांच होती है।",
    },
    KnowledgeEntry {
        id: "eligibility_general",
        keywords: &[
            "eligible", "eligibility", "who can donate", "can i donate", "am i eligible",
            "self check", "age", "weight", "criteria", "donate blood", "blood donation",
            "தகுதி", "வயது", "எடை", "पात्रता", "उम्र", "वजन", "donate panna", "raktdaan",
        ],
        source: "India NBTC Voluntary Donation Guidelines",
        en: "General criteria in India: healthy adults aged 18–65 years, minimum 45 kg (50 kg for 450 ml), haemoglobin >= 12.5 g/dL, and normal pulse/BP. Try the Eligibility Self-Check page (/eligibility) to check your readiness — final eligibility is always assessed onsite by an authorized medical officer.",
        ta: "பொதுத் தகுதி: 18–65 வயது, குறைந்தது 45 கிலோ எடை, ஹீமோகுளோபின் ≥ 12.5 g/dL. /eligibility பக்கத்தில் சுய-சரிபார்ப்பு செய்யலாம். இறுதித் தகுதியை மருத்துவ அதிகாரியே நேரில் உறுதிசெய்வார்.",
        hi: "सामान्य पात्रता: 18–65 वर्ष आयु, न्यूनतम 45 किग्रा वजन और हीमोग्लोबिन ≥ 12.5 g/dL। /eligibility पेज पर सेल्फ-चेक करें। अंतिम पात्रता केंद्र पर चिकित्सा अधिकारी तय करते हैं।",
    },
    KnowledgeEntry {
        id: "components_shelf_life",
        keywords: &["component", "prbc", "platelet", "plasma", "ffp", "cryo", "whole blood", "expiry", "expire", "shelf life", "fefo", "wastage", "காலாவதி", "பிளேட்லெட்", "பிளாஸ்மா", "प्लेटलेट", "प्लाज्मा", "समाप्ति"],
        source: "WHO / NBTC Storage Reference",
        en: "Standard shelf lives: Whole Blood 35 days (CPDA-1, 2–6°C), PRBC 42 days (SAGM, 2–6°C), Platelets 5 days (20–24°C with agitation), FFP & Cryoprecipitate 365 days (<= −18°C). FEFO (First Expiry, First Out) issues earliest-expiring safe units first to cut preventable wastage.",
        ta: "நிலையான சேமிப்புக் காலம்: முழு இரத்தம் 35 நாட்கள், PRBC 42 நாட்கள், பிளேட்லெட் 5 நாட்கள், FFP / கிரையோ 365 நாட்கள் (≤ −18°C). FEFO முறை முதலில் காலாவதியாகுபவற்றைப் பயன்படுத்தி வீணாக்கத்தைக் குறைக்கிறது.",
        hi: "मानक जीवनकाल: पूर्ण रक्त 35 दिन, PRBC 42 दिन, प्लेटलेट्स 5 दिन, FFP / क्रायो 365 दिन (≤ −18°C)। FEFO पहले समाप्त होने वाली यूनिट को प्राथमिकता देकर अपव्यय कम करता है।",
    },
    KnowledgeEntry {
        id: "procedure_and_docs",
        keywords: &["document", "id proof", "aadhaar", "passport", "procedure", "process", "steps", "prepare", "ஆவணம்", "அடையாள", "दस्तावेज़", "आधार", "प्रक्रिया"],
        source: "India NBTC Voluntary Donation Procedure",
        en: "Bring a valid government photo ID (Aadhaar, Passport, Driving Licence, or Voter ID). The flow is: registration, confidential medical screening, sterile donation (~10 minutes), and short observation with refreshments.",
        ta: "செல்லுபடியாகும் அரசு புகைப்பட அடையாள அட்டை (ஆதார், பாஸ்போர்ட், ஓட்டுநர் உரிமம்) எடுத்துச் செல்லுங்கள். பதிவு, மருத்துவப் பரிசோதனை, இரத்ததானம் (~10 நிமிடம்), மற்றும் ஓய்வு/பானம் என்பது நடைமுறை.",
        hi: "वैध सरकारी फोटो आईडी (आधार, पासपोर्ट, लाइसेंस, वोटर आईडी) साथ रखें। प्रक्रिया: पंजीकरण, चिकित्सा जांच, रक्तदान (~10 मिनट), और जलपान के साथ विश्राम।",
    },
    KnowledgeEntry {
        id: "blood_groups_basics",
        keywords: &["blood group", "blood type", "abo", "rh", "o positive", "o negative", "ab positive", "ab negative", "a positive", "b positive", "universal", "இரத்த வகை", "रक्त समूह", "iratham"],
        source: "WHO / Red Cross Educational Reference",
        en: "Blood is grouped by ABO (A, B, AB, O) and Rh (+/−), giving 8 common types. Educational charts explain general concepts, but real transfusion safety always requires lab cross-matching by a licensed blood bank before every transfusion.",
        ta: "இரத்தம் ABO (A, B, AB, O) மற்றும் Rh (+/−) அடிப்படையில் 8 வகைகளாகப் பிரிக்கப்படுகிறது. ஆனால் ஒவ்வொரு இரத்த மாற்றத்திற்கும் ஆய்வக cross-match பரிசோதனை கட்டாயம்.",
        hi: "रक्त को ABO (A, B, AB, O) और Rh (+/−) से 8 प्रमुख समूहों में बांटा जाता है। वास्तविक ट्रांसफ्यूज़न से पहले अधिकृत ब्लड बैंक में लैब क्रॉस-मैच परीक्षण अनिवार्य है।",
    },
    KnowledgeEntry {
        id: "location_privacy",
        keywords: &["location", "gps", "privacy", "share", "revoke", "stop sharing", "consent", "இருப்பிடம்", "தனியுரிமை", "लोकेशन", "प्राइवेसी"],
        source: "HEMO LINK AI Privacy Design",
        en: "Donor location sharing is strictly temporary and consent-based. It starts only if you voluntarily accept a request and turn on location sharing, and you can click Revoke anytime — it also stops automatically once the request closes.",
        ta: "கொடையாளர் இருப்பிடப் பகிர்வு தற்காலிகமானது மற்றும் அனுமதியுடன் மட்டுமே. நீங்கள் கோரிக்கையை ஏற்று அனுமதித்தால் மட்டுமே தொடங்கும்; எப்போது வேண்டுமானாலும் Revoke செய்யலாம்.",
        hi: "डोनर लोकेशन शेयरिंग पूरी तरह अस्थायी और सहमति-आधारित है। यह केवल अनुरोध स्वीकार करने और अनुमति देने पर शुरू होती है, और Revoke करने या अनुरोध बंद होने पर तुरंत रुक जाती है।",
    },
    KnowledgeEntry {
        id: "account_password_lang",
        keywords: &["password", "forgot", "reset", "login", "sign up", "register", "language", "tamil", "hindi", "english", "கடவுச்சொல்", "மொழி", "पासवर्ड", "भाषा"],
        source: "HEMO LINK AI Account Guide",
        en: "Use Sign In / Create Account with Email or Google on the login page. If you forgot your password, click 'Forgot password?' to receive a reset link. Change English, Tamil, or Hindi anytime from the top-right language menu without losing your work.",
        ta: "உள்நுழைவு பக்கத்தில் Google அல்லது மின்னஞ்சல் மூலம் உள்நுழையலாம். கடவுச்சொல் மறந்தால் 'Forgot password?' கிளிக் செய்யவும். மேலே உள்ள மொழி மெனுவில் தமிழ்/ஆங்கிலம்/இந்தி மாற்றலாம்.",
        hi: "लॉगिन पेज पर Google या ईमेल से साइन इन/साइन अप करें। पासवर्ड भूलने पर 'Forgot password?' से रीसेट लिंक पाएँ। ऊपर दाएँ भाषा मेनू से कभी भी भाषा बदलें।",
    },
    KnowledgeEntry {
        id: "organ_awareness",
        keywords: &["organ", "notto", "rotto", "sotto", "thota", "pledge", "cornea", "eye donation", "உறுப்பு", "अंगदान", "uruppu", "angdaan"],
        source: "NOTTO / THOTA Official Reference",
        en: "Organ donation in India is governed by THOTA (1994). Official pledge registration happens through NOTTO (notto.mohfw.gov.in), ROTTO, and SOTTO. HEMO LINK AI strictly shares awareness info only — no organ tracking, matching, trading, or allocation.",
        ta: "இந்தியாவில் உறுப்பு தானம் THOTA சட்டத்தின் கீழ் NOTTO, ROTTO, SOTTO வழியாகப் பதிவு செய்யப்படுகிறது. HEMO LINK AI விழிப்புணர்வுத் தகவல்களை மட்டுமே வழங்குகிறது.",
        hi: "भारत में अंगदान THOTA (1994) के अंतर्गत NOTTO, ROTTO और SOTTO द्वारा पंजीकृत होता है। HEMO LINK AI केवल जागरूकता और आधिकारिक मार्गदर्शन देता है।",
    },
];

/// Role-aware reply tailoring greetings and "what can you do" directly to the logged-in account.
pub fn retrieve_role_aware_reply(
    input: &str,
    language: LanguageCode,
    role: Option<UserRole>,
    user_name: &str,
) -> Option<(String, Vec<String>)> {
    let lower = input.to_ascii_lowercase();
    let is_greeting = ["hi", "hello", "hey", "vanakkam", "namaste", "வணக்கம்", "नमस्ते", "good morning", "good evening", "good afternoon"]
        .iter()
        .any(|kw| {
            if kw.len() <= 3 {
                lower.split(|c: char| !c.is_alphanumeric()).any(|t| t == *kw)
            } else {
                lower.contains(*kw)
            }
        });
    let is_help = ["who are you", "what can you do", "help me", "what should i do", "என்ன செய்யலாம்", "क्या कर सकते"]
        .iter()
        .any(|kw| lower.contains(*kw));

    if is_greeting || is_help {
        let first_name = user_name.split_whitespace().next().unwrap_or(user_name);
        let text = match (language, role) {
            (LanguageCode::Ta, Some(UserRole::Donor)) => format!("வணக்கம் {first_name}! நீங்கள் தன்னார்வ கொடையாளராக உள்ளீர்கள். தகுதி சுய-சரிபார்ப்பு (/eligibility), தயார்நிலை புதுப்பிப்பு, அவசரக் கோரிக்கைகளுக்குப் பதிலளிப்பது, அல்லது இரத்ததானக் கேள்விகள் பற்றி என்னிடம் கேட்கலாம்."),
            (LanguageCode::Ta, Some(UserRole::Patient)) => format!("வணக்கம் {first_name}! அவசர இரத்தக் கோரிக்கை உருவாக்க, அருகிலுள்ள இரத்த வங்கிகளை வரைபடத்தில் காண, அல்லது இரத்த இருப்பைச் சரிபார்க்க உதவுகிறேன்."),
            (LanguageCode::Ta, Some(UserRole::Hospital)) => format!("வணக்கம் {first_name}! மருத்துவமனைக் கோரிக்கை ஒருங்கிணைப்பு, இரத்த வங்கி இருப்பு மற்றும் காலாவதி அறிக்கைகளைப் பார்க்க உதவுகிறேன்."),
            (LanguageCode::Ta, Some(UserRole::BloodBank)) => format!("வணக்கம் {first_name}! FEFO இரத்த அலகு சேர்க்கை, காலாவதி கண்காணிப்பு, மற்றும் வீணாக்கத் தடுப்பு அறிக்கைகளில் உதவுகிறேன்."),
            (LanguageCode::Hi, Some(UserRole::Donor)) => format!("नमस्ते {first_name}! आप स्वैच्छिक रक्तदाता के रूप में लॉग इन हैं। आप पात्रता सेल्फ-चेक, उपलब्धता अपडेट, आपातकालीन अनुरोधों पर प्रतिक्रिया या रक्तदान संबंधी प्रश्न पूछ सकते हैं।"),
            (LanguageCode::Hi, Some(UserRole::Patient)) => format!("नमस्ते {first_name}! मैं आपातकालीन रक्त अनुरोध बनाने, निकटतम ब्लड बैंक खोजने और उपलब्धता जांचने में मदद कर सकता हूँ।"),
            (LanguageCode::Hi, Some(UserRole::Hospital)) => format!("नमस्ते {first_name}! अस्पताल अनुरोध समन्वय, ब्लड बैंक स्टॉक और समाप्ति रिपोर्ट के लिए मुझसे पूछें।"),
            (LanguageCode::Hi, Some(UserRole::BloodBank)) => format!("नमस्ते {first_name}! FEFO यूनिट प्रबंधन, समाप्ति अलर्ट और स्टॉक समीक्षा के लिए मैं सहायता कर सकता हूँ।"),
            (LanguageCode::En, Some(UserRole::Donor)) => format!("Hello {first_name}! Since you're signed in as a Voluntary Donor, I can help you check general donation eligibility, update your availability & consents, review open emergency requests, or answer donation questions."),
            (LanguageCode::En, Some(UserRole::Patient)) => format!("Hello {first_name}! As a Patient/Family Requester, I can help you check live blood availability, find nearby blood banks on the map, create an emergency request, and track donor responses."),
            (LanguageCode::En, Some(UserRole::Hospital)) => format!("Hello {first_name}! For your Hospital workspace, I can help coordinate emergency requests, review blood bank stock freshness, and inspect FEFO expiry reports."),
            (LanguageCode::En, Some(UserRole::BloodBank)) => format!("Hello {first_name}! For your Blood Bank workspace, I can guide unit registration, explain FEFO shelf-life rules, check expiry alerts, and review stock reports."),
            (LanguageCode::Ta, _) => format!("வணக்கம் {first_name}! இரத்ததானம், இருப்புத் தேடல் அல்லது அவசரக் கோரிக்கை குறித்து என்னிடம் கேளுங்கள்."),
            (LanguageCode::Hi, _) => format!("नमस्ते {first_name}! रक्तदान, स्टॉक खोज या आपातकालीन अनुरोध के बारे में कुछ भी पूछें।"),
            _ => format!("Hello {first_name}! Ask me about donation eligibility, blood components, FEFO expiry rules, nearby blood banks, or emergency requests."),
        };
        return Some((text, vec!["HEMO LINK AI Role-Aware Assistant".to_string()]));
    }

    retrieve_knowledge(input, language)
}

pub fn retrieve_knowledge(input: &str, language: LanguageCode) -> Option<(String, Vec<String>)> {
    let lower = input.to_ascii_lowercase();
    let mut best: Option<(&KnowledgeEntry, usize)> = None;

    for entry in KB {
        let mut score = 0usize;
        for kw in entry.keywords {
            if kw.contains(' ') {
                if lower.contains(*kw) {
                    score += 16 + kw.len().min(12);
                }
            } else if kw.is_ascii() && kw.len() <= 4 {
                // Short ASCII words must match on word boundaries so "care" never matches "scared" or "hi" matches "this".
                let boundary_hit = lower
                    .split(|c: char| !c.is_alphanumeric())
                    .any(|tok| tok == *kw);
                if boundary_hit {
                    score += 4;
                }
            } else if lower.contains(*kw) {
                score += kw.len().min(10);
            }
        }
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

/// Tailored fallback acknowledging the user's actual topic cleanly without exposing internal env variable names.
pub fn dynamic_fallback(input: &str, language: LanguageCode) -> String {
    let topic = input
        .chars()
        .take(70)
        .collect::<String>()
        .trim()
        .to_string();
    match language {
        LanguageCode::Ta => format!(
            "\"{topic}\" பற்றி உங்கள் கேள்வியை இன்னும் துல்லியமாகப் பதில் அளிக்க என்னிடம் சரிபார்க்கப்பட்ட தகவல் இல்லை. இப்போது இரத்ததான தகுதி மற்றும் இடைவெளி, எங்கே/எப்போது தானம் செய்வது, டாட்டூ/காய்ச்சல்/தடுப்பூசி, ஹீமோகுளோபின், உணவு மற்றும் ஓய்வு, இரத்தக் கூறுகள்/FEFO, அருகிலுள்ள வங்கிகள் அல்லது அவசரக் கோரிக்கை குறித்துக் கேட்கலாம்."
        ),
        LanguageCode::Hi => format!(
            "\"{topic}\" के बारे में मेरे पास अभी सटीक सत्यापित जानकारी उपलब्ध नहीं है। अभी आप रक्तदान पात्रता और अंतराल, कब/कहाँ रक्तदान करें, टैटू/बुखार/टीका, हीमोग्लोबिन, भोजन और आराम, रक्त घटक/FEFO, निकटतम ब्लड बैंक या आपातकालीन अनुरोध के बारे में पूछ सकते हैं।"
        ),
        LanguageCode::En => format!(
            "I don't have a verified answer for \"{topic}\" right now. Try asking about when or where to donate, eligibility criteria (age, weight, hemoglobin), tattoos/fever/vaccines/surgery, diabetes or BP, before/after care, blood components & FEFO, nearby blood banks, request tracking, location privacy, or organ donation awareness."
        ),
    }
}
