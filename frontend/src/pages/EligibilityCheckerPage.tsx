import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, ListChecks, RotateCcw } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useI18n } from "../i18n/I18nContext";

interface CheckItem {
  ok: boolean;
  label: string;
  detail: string;
}

const REQUIRED_ITEMS = {
  en: [
    {
      title: "Valid Government Photo ID",
      detail: "Carry Aadhaar, Passport, Driving Licence, or Voter ID for mandatory donor registration onsite.",
    },
    {
      title: "Age & Body Weight",
      detail: "General India NBTC reference: aged 18–65 years, weight ≥ 45 kg (for 350 ml) or ≥ 50 kg (for 450 ml).",
    },
    {
      title: "Haemoglobin Level (Onsite Test)",
      detail: "Blood bank staff check haemoglobin before donation (typically ≥ 12.5 g/dL for whole blood).",
    },
    {
      title: "Blood Pressure, Pulse & Temperature",
      detail: "Medical staff verify vital signs onsite to ensure donating is safe for you that day.",
    },
    {
      title: "Recovery Gap Since Last Donation",
      detail: "Whole blood standard gap in India: at least 90 days for males and 120 days for females.",
    },
    {
      title: "Recent Illness, Medicines & Vaccines",
      detail: "Disclose fever, cold, infections, antibiotics, diabetes/BP medicines, or recent vaccinations.",
    },
    {
      title: "Tattoos, Piercings, Surgery & Transfusion",
      detail: "Typical deferral is 6–12 months after tattoos, piercings, major surgery, or receiving blood.",
    },
    {
      title: "Pregnancy, Postpartum & Pre-Donation Care",
      detail: "Defer during pregnancy/postpartum; arrive well-rested after a balanced meal, water, and no alcohol (24 hrs).",
    },
  ],
  ta: [
    {
      title: "அரசு புகைப்பட அடையாள அட்டை",
      detail: "ஆதார், பாஸ்போர்ட், ஓட்டுநர் உரிமம் அல்லது வாக்காளர் அட்டையை மையத்திற்கு எடுத்துச் செல்லவும்.",
    },
    {
      title: "வயது & உடல் எடை",
      detail: "பொது NBTC வழிகாட்டுதல்: 18–65 வயது, குறைந்தது 45 கிலோ (350 மி.லி.) அல்லது 50 கிலோ (450 மி.லி.).",
    },
    {
      title: "ஹீமோகுளோபின் அளவு (மையத்தில் பரிசோதனை)",
      detail: "தானத்திற்கு முன் மருத்துவப் பணியாளர்கள் பரிசோதிப்பர் (பொதுவாக ≥ 12.5 g/dL).",
    },
    {
      title: "இரத்த அழுத்தம், நாடித்துடிப்பு & காய்ச்சல்",
      detail: "அன்றைய தினம் தானம் பாதுகாப்பானதா என்பதை மருத்துவர் நேரில் உறுதிசெய்வார்.",
    },
    {
      title: "கடைசி இரத்ததான இடைவெளி",
      detail: "இந்திய பொது இடைவெளி: ஆண்கள் குறைந்தது 90 நாட்கள், பெண்கள் 120 நாட்கள்.",
    },
    {
      title: "சமீபத்திய உடல்நலம், மருந்துகள் & தடுப்பூசி",
      detail: "காய்ச்சல், சளி, தொற்று, மாத்திரைகள், நீரிழிவு/BP அல்லது தடுப்பூசி விவரங்களைத் தெரிவிக்கவும்.",
    },
    {
      title: "டாட்டூ, துளையிடல், அறுவை சிகிச்சை",
      detail: "டாட்டூ, துளையிடல், பெரிய அறுவை சிகிச்சை அல்லது இரத்த மாற்றத்திற்குப் பின் பொதுவாக 6–12 மாதக் காத்திருப்பு.",
    },
    {
      title: "கர்ப்பம் & தானத்திற்கு முன் தயாரிப்பு",
      detail: "கர்ப்ப/பிரசவக் காலத்தில் தவிர்க்கவும்; உணவு, தண்ணீர், ஓய்வுடன் வரவும் (24 மணி நேரம் மது தவிர்க்கவும்).",
    },
  ],
  hi: [
    {
      title: "वैध सरकारी फोटो पहचान पत्र",
      detail: "पंजीकरण के लिए आधार, पासपोर्ट, ड्राइविंग लाइसेंस या वोटर आईडी साथ लाएं।",
    },
    {
      title: "आयु और वजन",
      detail: "सामान्य NBTC संदर्भ: 18–65 वर्ष, वजन ≥ 45 किग्रा (350 मि.ली.) या ≥ 50 किग्रा (450 मि.ली.)।",
    },
    {
      title: "हीमोग्लोबिन जांच (केंद्र पर)",
      detail: "ब्लड बैंक स्टाफ दान से पहले जांच करता है (सामान्यतः ≥ 12.5 g/dL)।",
    },
    {
      title: "रक्तचाप, नाड़ी और तापमान",
      detail: "अधिकृत स्टाफ सुरक्षित रक्तदान के लिए वाइटल संकेत जांचता है।",
    },
    {
      title: "पिछले रक्तदान से अंतराल",
      detail: "भारत में पूर्ण रक्तदान अंतराल: पुरुषों के लिए कम से कम 90 दिन, महिलाओं के लिए 120 दिन।",
    },
    {
      title: "हाल की बीमारी, दवाएं और टीके",
      detail: "बुखार, सर्दी, संक्रमण, एंटीबायोटिक, शुगर/BP दवाओं या हाल के टीके की जानकारी दें।",
    },
    {
      title: "टैटू, पियर्सिंग, सर्जरी व ट्रांसफ्यूज़न",
      detail: "टैटू, पियर्सिंग, बड़ी सर्जरी या रक्त चढ़ने के बाद सामान्यतः 6–12 माह प्रतीक्षा।",
    },
    {
      title: "गर्भावस्था व दान से पहले तैयारी",
      detail: "गर्भावस्था/प्रसव काल में टालें; भोजन, पानी व अच्छी नींद लेकर जाएं (24 घंटे पहले शराब नहीं)।",
    },
  ],
};

const COPY = {
  en: {
    title: "What to Check Before Donating Blood",
    subtitle:
      "Review the standard screening checks required before voluntary blood donation (India NBTC / WHO reference). No values are pre-filled.",
    disclaimer:
      "Educational reference checklist only — not medical clearance or a clinical decision. Final eligibility is always assessed onsite by an authorized medical officer.",
    requiredHeading: "Required Things Checked for Blood Donation",
    optionalHeading: "Optional Blank Self-Check (Nothing Pre-Selected)",
    optionalSub: "Enter only the details you know to preview reference notes — leaves results blank until you fill something in.",
    age: "Age (years)",
    weight: "Weight (kg)",
    gender: "Sex (for recovery interval reference)",
    genderPlaceholder: "Select…",
    male: "Male (90-day whole blood gap)",
    female: "Female (120-day whole blood gap)",
    lastDonated: "Last Whole Blood Donation Date",
    hb: "Known Haemoglobin (g/dL)",
    fever: "Fever, cold, cough, or active infection in the last 14 days",
    tattoo: "Tattoo or body piercing in the last 6–12 months",
    surgery: "Major surgery or blood transfusion in the last 6–12 months",
    pregnant: "Currently pregnant, delivered within 6–12 months, or breastfeeding",
    passTitle: "Entered Reference Items Look Within General Guidelines",
    waitTitle: "Review Recommended Based on What You Entered",
    emptyStateTitle: "No entries yet",
    emptyStateDesc: "Fill in any field or tick a condition on the left to check reference notes. Final screening is always done onsite.",
    reset: "Clear All",
    readyBadge: "Entered Items: Within Reference",
    waitBadge: "Reference Check: Review Needed",
    blankBadge: "Awaiting Your Input",
  },
  ta: {
    title: "இரத்ததானத்திற்கு முன் சரிபார்க்க வேண்டியவை",
    subtitle:
      "இரத்ததானத்திற்கு முன் அவசியம் சரிபார்க்கப்படும் விவரங்களைப் பார்க்கவும் (India NBTC / WHO பொது வழிகாட்டல்). எதுவும் முன்கூட்டியே நிரப்பப்படவில்லை.",
    disclaimer:
      "இது கல்விப் பட்டியல் மட்டுமே — மருத்துவ ஒப்புதல் அல்ல. இறுதித் தகுதியை மையத்தின் அங்கீகரிக்கப்பட்ட மருத்துவ அதிகாரியே உறுதிசெய்வார்.",
    requiredHeading: "இரத்ததானத்திற்குத் தேவையான சரிபார்ப்புகள்",
    optionalHeading: "விருப்ப சுய-சரிபார்ப்பு (காலி படிவம்)",
    optionalSub: "உங்களுக்குத் தெரிந்த விவரங்களை மட்டும் உள்ளிடவும்; நீங்கள் உள்ளிடும் வரை முடிவு காட்டப்படாது.",
    age: "வயது (ஆண்டுகள்)",
    weight: "எடை (கிலோ)",
    gender: "பாலினம் (தான இடைவெளி கணக்கிற்கு)",
    genderPlaceholder: "தேர்ந்தெடுக்கவும்…",
    male: "ஆண் (90 நாள் இடைவெளி)",
    female: "பெண் (120 நாள் இடைவெளி)",
    lastDonated: "கடைசி இரத்ததான தேதி",
    hb: "தெரிந்த ஹீமோகுளோபின் (g/dL)",
    fever: "கடந்த 14 நாட்களில் காய்ச்சல், சளி, இருமல் அல்லது தொற்று",
    tattoo: "கடந்த 6–12 மாதங்களில் டாட்டூ அல்லது துளையிடல்",
    surgery: "கடந்த 6–12 மாதங்களில் பெரிய அறுவை சிகிச்சை அல்லது இரத்த மாற்றம்",
    pregnant: "தற்போது கர்ப்பம், சமீபத்திய பிரசவம் அல்லது பாலூட்டல்",
    passTitle: "நீங்கள் உள்ளிட்ட விவரங்கள் பொது வழிகாட்டலுக்குப் பொருந்துகின்றன",
    waitTitle: "தற்காலிகக் காத்திருப்பு அல்லது மருத்துவ ஆய்வு பரிந்துரைக்கப்படுகிறது",
    emptyStateTitle: "இன்னும் எதுவும் உள்ளிடப்படவில்லை",
    emptyStateDesc: "இடதுபுறம் ஏதேனும் விவரத்தை உள்ளிட்டால் மட்டுமே குறிப்புகள் காட்டப்படும்.",
    reset: "அனைத்தையும் அழி",
    readyBadge: "உள்ளிட்டவை: பொருந்தும்",
    waitBadge: "ஆய்வு தேவை",
    blankBadge: "உள்ளீட்டிற்காகக் காத்திருக்கிறது",
  },
  hi: {
    title: "रक्तदान से पहले क्या जांचना जरूरी है",
    subtitle:
      "स्वैच्छिक रक्तदान से पहले आवश्यक सामान्य जांच देखें (NBTC भारत / WHO संदर्भ)। कोई भी मान पहले से भरा नहीं है।",
    disclaimer:
      "यह केवल शैक्षिक जांच सूची है — चिकित्सीय स्वीकृति नहीं। अंतिम पात्रता हमेशा अधिकृत चिकित्सा अधिकारी केंद्र पर तय करेंगे।",
    requiredHeading: "रक्तदान के लिए आवश्यक जांच सूची",
    optionalHeading: "वैकल्पिक खाली सेल्फ-चेक",
    optionalSub: "केवल अपनी ज्ञात जानकारी दर्ज करें — जब तक आप कुछ न भरें, कोई परिणाम नहीं दिखेगा।",
    age: "आयु (वर्ष)",
    weight: "वजन (किग्रा)",
    gender: "लिंग (अंतराल संदर्भ के लिए)",
    genderPlaceholder: "चुनें…",
    male: "पुरुष (90 दिन अंतराल)",
    female: "महिला (120 दिन अंतराल)",
    lastDonated: "पिछले रक्तदान की तिथि",
    hb: "ज्ञात हीमोग्लोबिन (g/dL)",
    fever: "पिछले 14 दिनों में बुखार, सर्दी, खांसी या संक्रमण",
    tattoo: "पिछले 6–12 महीनों में टैटू या पियर्सिंग",
    surgery: "पिछले 6–12 महीनों में बड़ी सर्जरी या ब्लड ट्रांसफ्यूज़न",
    pregnant: "वर्तमान में गर्भावस्था, हाल में प्रसव या स्तनपान",
    passTitle: "दर्ज विवरण सामान्य संदर्भ सीमा में हैं",
    waitTitle: "अस्थायी प्रतीक्षा या चिकित्सा जांच की सलाह",
    emptyStateTitle: "अभी कोई विवरण दर्ज नहीं है",
    emptyStateDesc: "बाईं ओर कोई मान दर्ज करें या विकल्प चुनें तभी संदर्भ टिप्पणी दिखेगी।",
    reset: "सभी साफ़ करें",
    readyBadge: "दर्ज विवरण: सामान्य",
    waitBadge: "जांच आवश्यक",
    blankBadge: "इनपुट की प्रतीक्षा",
  },
};

export function EligibilityCheckerPage() {
  const { language } = useI18n();
  const c = COPY[language];
  const reqList = REQUIRED_ITEMS[language];

  // Zero pre-filled defaults — everything starts strictly blank / unchecked.
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState<"" | "male" | "female">("");
  const [lastDonated, setLastDonated] = useState("");
  const [hb, setHb] = useState("");
  const [hadFever, setHadFever] = useState(false);
  const [hadTattoo, setHadTattoo] = useState(false);
  const [hadSurgery, setHadSurgery] = useState(false);
  const [isPregnant, setIsPregnant] = useState(false);

  const checks = useMemo<CheckItem[]>(() => {
    const list: CheckItem[] = [];

    if (age.trim() !== "") {
      const ageNum = Number(age);
      list.push({
        ok: Number.isFinite(ageNum) && ageNum >= 18 && ageNum <= 65,
        label:
          language === "ta"
            ? "வயது 18–65 ஆண்டுகள்"
            : language === "hi"
              ? "आयु 18–65 वर्ष"
              : "Age 18–65 years",
        detail:
          ageNum >= 18 && ageNum <= 65
            ? `${ageNum} yrs is within standard NBTC reference age.`
            : "Standard voluntary whole blood donation age is 18–65 years.",
      });
    }

    if (weight.trim() !== "") {
      const wtNum = Number(weight);
      list.push({
        ok: Number.isFinite(wtNum) && wtNum >= 45,
        label:
          language === "ta"
            ? "குறைந்தபட்ச எடை 45 கிலோ"
            : language === "hi"
              ? "न्यूनतम वजन 45 किग्रा"
              : "Minimum weight 45 kg",
        detail:
          wtNum >= 50
            ? `${wtNum} kg meets reference weight for 350 ml or 450 ml.`
            : wtNum >= 45
              ? `${wtNum} kg meets reference weight for 350 ml.`
              : "Minimum reference weight is 45 kg.",
      });
    }

    if (lastDonated) {
      const daysSince = Math.floor(
        (Date.now() - new Date(`${lastDonated}T00:00:00`).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (gender === "") {
        list.push({
          ok: daysSince >= 120,
          label: "Recovery gap since last donation",
          detail: `${Math.max(0, daysSince)} days elapsed. Select Sex above to compare against the 90-day (male) or 120-day (female) whole blood gap.`,
        });
      } else {
        const minGapDays = gender === "female" ? 120 : 90;
        const ok = daysSince >= minGapDays;
        list.push({
          ok,
          label: `Recovery gap (>= ${minGapDays} days)`,
          detail: ok
            ? `${daysSince} days since last donation.`
            : `Only ${Math.max(0, daysSince)} days passed; wait ${Math.max(1, minGapDays - daysSince)} more day(s) under standard guidance.`,
        });
      }
    }

    if (hb.trim() !== "") {
      const hbNum = Number(hb);
      list.push({
        ok: Number.isFinite(hbNum) && hbNum >= 12.5,
        label: "Haemoglobin >= 12.5 g/dL",
        detail:
          hbNum >= 12.5
            ? `${hbNum} g/dL meets reference level (always re-checked onsite).`
            : "Below standard 12.5 g/dL reference; consult a doctor and re-check onsite.",
      });
    }

    if (hadFever) {
      list.push({
        ok: false,
        label: "Recent fever / infection",
        detail: "Wait until fully recovered and off antibiotics (typically 7–14 days or longer for dengue/malaria).",
      });
    }
    if (hadTattoo) {
      list.push({
        ok: false,
        label: "Recent tattoo / piercing",
        detail: "Typical deferral is 6–12 months; confirm exact period with the blood bank.",
      });
    }
    if (hadSurgery) {
      list.push({
        ok: false,
        label: "Recent surgery / transfusion",
        detail: "Typical deferral is 6–12 months pending medical officer evaluation.",
      });
    }
    if (gender === "female" && isPregnant) {
      list.push({
        ok: false,
        label: "Pregnancy / postpartum / breastfeeding",
        detail: "Deferral is generally advised during pregnancy and 6–12 months after delivery.",
      });
    }

    return list;
  }, [age, weight, gender, lastDonated, hb, hadFever, hadTattoo, hadSurgery, isPregnant, language]);

  const hasInput = checks.length > 0;
  const allOk = hasInput && checks.every((item) => item.ok);

  const handleReset = () => {
    setAge("");
    setWeight("");
    setGender("");
    setLastDonated("");
    setHb("");
    setHadFever(false);
    setHadTattoo(false);
    setHadSurgery(false);
    setIsPregnant(false);
  };

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{c.title}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {c.subtitle}
          </p>
        </div>
        {hasInput && (
          <button type="button" className="btn-secondary btn-sm" onClick={handleReset}>
            <RotateCcw size={14} aria-hidden="true" />
            {c.reset}
          </button>
        )}
      </div>

      <ErrorBanner variant="warning" message={c.disclaimer} />

      {/* Primary: Required Things to Check for Blood Donation */}
      <section className="surface-card card-padded" aria-labelledby="required-checks-heading">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <ListChecks size={19} color="var(--color-mint)" aria-hidden="true" />
          <h2 id="required-checks-heading" style={{ fontSize: "1.12rem" }}>
            {c.requiredHeading}
          </h2>
        </div>
        <div className="info-grid">
          {reqList.map((item, idx) => (
            <article key={item.title} className="info-card">
              <strong style={{ fontSize: "0.9rem", color: "var(--color-mint)" }}>
                {idx + 1}. {item.title}
              </strong>
              <p style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}>{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Optional Blank Self-Check (No pre-selected defaults) */}
      <div className="command-grid">
        <section className="surface-card card-padded">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ClipboardCheck size={18} color="var(--color-mint)" aria-hidden="true" />
            <div>
              <h2 style={{ fontSize: "1.06rem" }}>{c.optionalHeading}</h2>
              <p style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>{c.optionalSub}</p>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="elig-age" className="field-label">{c.age}</label>
              <input
                id="elig-age"
                type="number"
                min={1}
                max={120}
                className="field-input"
                placeholder="Enter age"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="elig-weight" className="field-label">{c.weight}</label>
              <input
                id="elig-weight"
                type="number"
                min={1}
                max={250}
                className="field-input"
                placeholder="Enter weight in kg"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="elig-gender" className="field-label">{c.gender}</label>
              <select
                id="elig-gender"
                className="field-select"
                value={gender}
                onChange={(e) => setGender(e.target.value as "" | "male" | "female")}
              >
                <option value="">{c.genderPlaceholder}</option>
                <option value="male">{c.male}</option>
                <option value="female">{c.female}</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="elig-last" className="field-label">{c.lastDonated}</label>
              <input
                id="elig-last"
                type="date"
                className="field-input"
                value={lastDonated}
                onChange={(e) => setLastDonated(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="elig-hb" className="field-label">{c.hb}</label>
              <input
                id="elig-hb"
                type="number"
                step="0.1"
                className="field-input"
                placeholder="e.g., 13.0"
                value={hb}
                onChange={(e) => setHb(e.target.value)}
              />
            </div>
          </div>

          <div className="card-stack">
            <label className="consent-row">
              <input type="checkbox" checked={hadFever} onChange={(e) => setHadFever(e.target.checked)} />
              <span style={{ fontSize: "0.87rem" }}>{c.fever}</span>
            </label>
            <label className="consent-row">
              <input type="checkbox" checked={hadTattoo} onChange={(e) => setHadTattoo(e.target.checked)} />
              <span style={{ fontSize: "0.87rem" }}>{c.tattoo}</span>
            </label>
            <label className="consent-row">
              <input type="checkbox" checked={hadSurgery} onChange={(e) => setHadSurgery(e.target.checked)} />
              <span style={{ fontSize: "0.87rem" }}>{c.surgery}</span>
            </label>
            {gender === "female" && (
              <label className="consent-row">
                <input type="checkbox" checked={isPregnant} onChange={(e) => setIsPregnant(e.target.checked)} />
                <span style={{ fontSize: "0.87rem" }}>{c.pregnant}</span>
              </label>
            )}
          </div>
        </section>

        <section className="surface-card card-padded">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <StatusBadge
              tone={!hasInput ? "neutral" : allOk ? "mint" : "amber"}
              label={!hasInput ? c.blankBadge : allOk ? c.readyBadge : c.waitBadge}
            />
          </div>

          {!hasInput ? (
            <div className="empty-state">
              <ClipboardCheck size={24} aria-hidden="true" />
              <strong>{c.emptyStateTitle}</strong>
              <p>{c.emptyStateDesc}</p>
            </div>
          ) : (
            <>
              <h2 style={{ fontSize: "1.14rem", color: allOk ? "var(--color-mint)" : "var(--color-amber)" }}>
                {allOk ? c.passTitle : c.waitTitle}
              </h2>
              <div className="card-stack">
                {checks.map((item) => (
                  <div
                    key={item.label}
                    style={{
                      display: "flex",
                      gap: "0.65rem",
                      padding: "0.75rem 0.85rem",
                      borderRadius: "var(--radius-sm)",
                      background: "rgba(5, 12, 10, 0.58)",
                      border: `1px solid ${item.ok ? "rgba(66, 214, 176, 0.28)" : "rgba(233, 173, 73, 0.38)"}`,
                    }}
                  >
                    {item.ok ? (
                      <CheckCircle2 size={18} color="var(--color-mint)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={18} color="var(--color-amber)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    )}
                    <div>
                      <strong style={{ fontSize: "0.88rem" }}>{item.label}</strong>
                      <p style={{ fontSize: "0.79rem", color: "var(--color-text-secondary)" }}>{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
