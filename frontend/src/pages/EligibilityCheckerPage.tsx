import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, RotateCcw } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useI18n } from "../i18n/I18nContext";

interface CheckItem {
  ok: boolean;
  label: string;
  detail: string;
}

const COPY = {
  en: {
    title: "Blood Donation Eligibility Self-Check",
    subtitle:
      "Answer general reference questions based on India NBTC / WHO guidelines to see if you may be ready to visit a licensed blood bank.",
    disclaimer:
      "Educational self-check only — not medical clearance or a clinical decision. Final eligibility is always assessed onsite by an authorized medical officer.",
    age: "Age (years)",
    weight: "Weight (kg)",
    gender: "Sex (for recovery interval reference)",
    male: "Male (90-day whole blood gap)",
    female: "Female (120-day whole blood gap)",
    lastDonated: "Last Whole Blood Donation Date (optional)",
    hb: "Known Haemoglobin (g/dL, optional)",
    fever: "Fever, cold, cough, or active infection in the last 14 days",
    tattoo: "Tattoo or body piercing in the last 6–12 months",
    surgery: "Major surgery or blood transfusion in the last 6–12 months",
    pregnant: "Currently pregnant, delivered within 6–12 months, or breastfeeding",
    meal: "I plan to eat a meal, hydrate well, and sleep properly before donating",
    passTitle: "Likely Meets General Reference Criteria",
    waitTitle: "Suggested Temporary Wait or Medical Review",
    reset: "Reset Checklist",
    readyBadge: "Reference Check: Ready",
    waitBadge: "Reference Check: Review Needed",
  },
  ta: {
    title: "இரத்ததான தகுதி சுய-சரிபார்ப்பு",
    subtitle:
      "NBTC இந்தியா / WHO பொது வழிகாட்டுதல்களின் அடிப்படையில் நீங்கள் இரத்ததானம் செய்யத் தயாரா எனச் சரிபார்க்கவும்.",
    disclaimer:
      "இது கல்வி சுய-சரிபார்ப்பு மட்டுமே — மருத்துவ ஒப்புதல் அல்ல. இறுதித் தகுதியை மையத்தின் அங்கீகரிக்கப்பட்ட மருத்துவ அதிகாரியே உறுதிசெய்வார்.",
    age: "வயது (ஆண்டுகள்)",
    weight: "எடை (கிலோ)",
    gender: "பாலினம் (தான இடைவெளி கணக்கிற்கு)",
    male: "ஆண் (90 நாள் இடைவெளி)",
    female: "பெண் (120 நாள் இடைவெளி)",
    lastDonated: "கடைசி இரத்ததான தேதி (விருப்பத்திற்குரியது)",
    hb: "தெரிந்த ஹீமோகுளோபின் (g/dL, விருப்பத்திற்குரியது)",
    fever: "கடந்த 14 நாட்களில் காய்ச்சல், சளி, இருமல் அல்லது தொற்று இருந்ததா?",
    tattoo: "கடந்த 6–12 மாதங்களில் டாட்டூ அல்லது துளையிடல் செய்தீர்களா?",
    surgery: "கடந்த 6–12 மாதங்களில் பெரிய அறுவை சிகிச்சை அல்லது இரத்த மாற்றம் நடந்ததா?",
    pregnant: "தற்போது கர்ப்பமாக இருக்கிறீர்களா அல்லது சமீபத்திய பிரசவம்/பாலூட்டல்?",
    meal: "தானத்திற்கு முன் உணவு, தண்ணீர் மற்றும் நல்ல ஓய்வு எடுப்பேன்",
    passTitle: "பொது வழிகாட்டல் அளவுகோல்களுக்குப் பொருந்துகிறது",
    waitTitle: "தற்காலிகக் காத்திருப்பு அல்லது மருத்துவ ஆய்வு பரிந்துரைக்கப்படுகிறது",
    reset: "மீட்டமை",
    readyBadge: "சுய-சரிபார்ப்பு: தயார்",
    waitBadge: "சுய-சரிபார்ப்பு: ஆய்வு தேவை",
  },
  hi: {
    title: "रक्तदान पात्रता सेल्फ-चेक",
    subtitle:
      "NBTC भारत / WHO सामान्य दिशानिर्देशों के आधार पर देखें कि क्या आप रक्तदान के लिए केंद्र जा सकते हैं।",
    disclaimer:
      "यह केवल शैक्षिक सेल्फ-चेक है — चिकित्सीय स्वीकृति नहीं। अंतिम पात्रता हमेशा अधिकृत चिकित्सा अधिकारी द्वारा केंद्र पर तय की जाती है।",
    age: "आयु (वर्ष)",
    weight: "वजन (किग्रा)",
    gender: "लिंग (अंतराल संदर्भ के लिए)",
    male: "पुरुष (90 दिन अंतराल)",
    female: "महिला (120 दिन अंतराल)",
    lastDonated: "पिछले रक्तदान की तिथि (वैकल्पिक)",
    hb: "ज्ञात हीमोग्लोबिन (g/dL, वैकल्पिक)",
    fever: "पिछले 14 दिनों में बुखार, सर्दी, खांसी या संक्रमण",
    tattoo: "पिछले 6–12 महीनों में टैटू या पियर्सिंग",
    surgery: "पिछले 6–12 महीनों में बड़ी सर्जरी या ब्लड ट्रांसफ्यूज़न",
    pregnant: "वर्तमान में गर्भावस्था, हाल में प्रसव या स्तनपान",
    meal: "मैं दान से पहले भोजन, पर्याप्त पानी और अच्छी नींद लूँगा/लूँगी",
    passTitle: "सामान्य संदर्भ मानदंड पूरे प्रतीत होते हैं",
    waitTitle: "अस्थायी प्रतीक्षा या चिकित्सा जांच की सलाह",
    reset: "रीसेट करें",
    readyBadge: "सेल्फ-चेक: तैयार",
    waitBadge: "सेल्फ-चेक: जांच आवश्यक",
  },
};

export function EligibilityCheckerPage() {
  const { language } = useI18n();
  const c = COPY[language];

  const [age, setAge] = useState("24");
  const [weight, setWeight] = useState("58");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [lastDonated, setLastDonated] = useState("");
  const [hb, setHb] = useState("");
  const [hadFever, setHadFever] = useState(false);
  const [hadTattoo, setHadTattoo] = useState(false);
  const [hadSurgery, setHadSurgery] = useState(false);
  const [isPregnant, setIsPregnant] = useState(false);
  const [prepared, setPrepared] = useState(true);

  const checks = useMemo<CheckItem[]>(() => {
    const ageNum = Number(age);
    const wtNum = Number(weight);
    const minGapDays = gender === "female" ? 120 : 90;
    const list: CheckItem[] = [];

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
          ? language === "ta"
            ? `${ageNum} வயது NBTC பொது வரம்பிற்குள் உள்ளது.`
            : language === "hi"
              ? `${ageNum} वर्ष मानक NBTC आयु सीमा में है।`
              : `${ageNum} yrs is within standard NBTC reference age.`
          : language === "ta"
            ? "பொது முழு இரத்ததான வயது வரம்பு 18–65 ஆண்டுகள்."
            : language === "hi"
              ? "सामान्य पूर्ण रक्तदान आयु सीमा 18–65 वर्ष है।"
              : "Standard voluntary whole blood donation age is 18–65 years.",
    });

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
          ? language === "ta"
            ? `${wtNum} கிலோ — 350 அல்லது 450 மிலி அளவுகோலுக்குப் பொருந்தும்.`
            : language === "hi"
              ? `${wtNum} किग्रा — 350 या 450 मि.ली. संदर्भ के अनुरूप है।`
              : `${wtNum} kg meets reference weight for 350 ml or 450 ml.`
          : wtNum >= 45
            ? language === "ta"
              ? `${wtNum} கிலோ — 350 மிலி அளவுகோலுக்குப் பொருந்தும்.`
              : language === "hi"
                ? `${wtNum} किग्रा — 350 मि.ली. संदर्भ के अनुरूप है।`
                : `${wtNum} kg meets reference weight for 350 ml.`
            : language === "ta"
              ? "குறைந்தபட்ச பொது எடை வரம்பு 45 கிலோ."
              : language === "hi"
                ? "न्यूनतम संदर्भ वजन 45 किग्रा है।"
                : "Minimum reference weight is 45 kg.",
    });

    if (lastDonated) {
      const daysSince = Math.floor(
        (Date.now() - new Date(`${lastDonated}T00:00:00`).getTime()) / (1000 * 60 * 60 * 24)
      );
      const ok = daysSince >= minGapDays;
      list.push({
        ok,
        label:
          language === "ta"
            ? `தான இடைவெளி (>= ${minGapDays} நாட்கள்)`
            : language === "hi"
              ? `रक्तदान अंतराल (>= ${minGapDays} दिन)`
              : `Recovery gap (>= ${minGapDays} days)`,
        detail: ok
          ? language === "ta"
            ? `கடைசி தானத்திற்குப் பிறகு ${daysSince} நாட்கள் ஆகிவிட்டன.`
            : language === "hi"
              ? `पिछले रक्तदान से ${daysSince} दिन पूरे हो चुके हैं।`
              : `${daysSince} days since last donation.`
          : language === "ta"
            ? `${Math.max(0, daysSince)} நாட்கள் மட்டுமே ஆகியுள்ளன; மேலும் ${Math.max(1, minGapDays - daysSince)} நாள் காத்திருக்கவும்.`
            : language === "hi"
              ? `केवल ${Math.max(0, daysSince)} दिन हुए हैं; ${Math.max(1, minGapDays - daysSince)} और दिन प्रतीक्षा करें।`
              : `Only ${Math.max(0, daysSince)} days passed; wait ${Math.max(1, minGapDays - daysSince)} more day(s) under standard guidance.`,
      });
    }

    if (hb.trim() !== "") {
      const hbNum = Number(hb);
      list.push({
        ok: Number.isFinite(hbNum) && hbNum >= 12.5,
        label:
          language === "ta"
            ? "ஹீமோகுளோபின் >= 12.5 g/dL"
            : language === "hi"
              ? "हीमोग्लोबिन >= 12.5 g/dL"
              : "Haemoglobin >= 12.5 g/dL",
        detail:
          hbNum >= 12.5
            ? language === "ta"
              ? `${hbNum} g/dL பொது வரம்பிற்குள் உள்ளது (மையத்தில் மீண்டும் பரிசோதிக்கப்படும்).`
              : language === "hi"
                ? `${hbNum} g/dL मानक स्तर में है (केंद्र पर पुनः जांच होगी)।`
                : `${hbNum} g/dL meets reference level (re-checked onsite).`
            : language === "ta"
              ? "12.5 g/dL-க்கும் குறைவு; மருத்துவரை அணுகி மையத்தில் சரிபார்க்கவும்."
              : language === "hi"
                ? "मानक 12.5 g/dL से कम है; चिकित्सक से परामर्श लें।"
                : "Below standard 12.5 g/dL reference; consult a doctor and re-check onsite.",
      });
    }

    if (hadFever) {
      list.push({
        ok: false,
        label:
          language === "ta"
            ? "சமீபத்திய காய்ச்சல் / தொற்று"
            : language === "hi"
              ? "हाल में बुखार / संक्रमण"
              : "Recent fever / infection",
        detail:
          language === "ta"
            ? "முழுமையாக குணமடைந்து நுண்ணுயிர் எதிர்ப்பி முடிந்த பின் (பொதுவாக 7–14 நாட்கள்) தானம் செய்யவும்."
            : language === "hi"
              ? "पूर्णतः स्वस्थ होने के बाद (सामान्यतः 7–14 दिन, डेंगू/मलेरिया में अधिक) प्रतीक्षा करें।"
              : "Wait until fully recovered and off antibiotics (typically 7–14 days or longer for dengue/malaria).",
      });
    }
    if (hadTattoo) {
      list.push({
        ok: false,
        label:
          language === "ta"
            ? "சமீபத்திய டாட்டூ / துளையிடல்"
            : language === "hi"
              ? "हाल में टैटू / पियर्सिंग"
              : "Recent tattoo / piercing",
        detail:
          language === "ta"
            ? "பொதுவாக 6–12 மாதங்கள் காத்திருக்க வேண்டும்; இரத்த வங்கியில் உறுதிசெய்யவும்."
            : language === "hi"
              ? "सामान्यतः 6–12 माह का अंतराल होता है; ब्लड बैंक से पुष्टि करें।"
              : "Typical deferral is 6–12 months; confirm exact period with the blood bank.",
      });
    }
    if (hadSurgery) {
      list.push({
        ok: false,
        label:
          language === "ta"
            ? "சமீபத்திய அறுவை சிகிச்சை / இரத்த மாற்றம்"
            : language === "hi"
              ? "हाल में सर्जरी / ट्रांसफ्यूज़न"
              : "Recent surgery / transfusion",
        detail:
          language === "ta"
            ? "மருத்துவ அதிகாரியின் ஆய்வுக்கு முன் பொதுவாக 6–12 மாதங்கள் காத்திருக்க வேண்டும்."
            : language === "hi"
              ? "चिकित्सा अधिकारी की समीक्षा से पहले सामान्यतः 6–12 माह प्रतीक्षा आवश्यक है।"
              : "Typical deferral is 6–12 months pending medical officer evaluation.",
      });
    }
    if (gender === "female" && isPregnant) {
      list.push({
        ok: false,
        label:
          language === "ta"
            ? "கர்ப்பம் / பிரசவத்திற்குப் பிந்தைய காலம்"
            : language === "hi"
              ? "गर्भावस्था / प्रसवोत्तर / स्तनपान"
              : "Pregnancy / postpartum / breastfeeding",
        detail:
          language === "ta"
            ? "கர்ப்பக் காலத்திலும் பிரசவத்திற்குப் பின் 6–12 மாதங்களும் தற்காலிகத் தவிர்ப்பு பரிந்துரைக்கப்படுகிறது."
            : language === "hi"
              ? "गर्भावस्था के दौरान और प्रसव के 6–12 माह तक दान स्थगित करने की सलाह दी जाती है।"
              : "Deferral is generally advised during pregnancy and 6–12 months after delivery.",
      });
    }
    if (!prepared) {
      list.push({
        ok: false,
        label:
          language === "ta"
            ? "உணவு, தண்ணீர் & ஓய்வு"
            : language === "hi"
              ? "भोजन, पानी व आराम"
              : "Meal, hydration & rest",
        detail:
          language === "ta"
            ? "தானத்திற்கு முன் சத்தான உணவு, போதுமான தண்ணீர் மற்றும் நல்ல ஓய்வு எடுக்கவும்."
            : language === "hi"
              ? "रक्तदान से पहले संतुलित भोजन, पर्याप्त पानी और अच्छी नींद लें।"
              : "Eat a balanced meal, hydrate well, and sleep properly before donating.",
      });
    }

    return list;
  }, [age, weight, gender, lastDonated, hb, hadFever, hadTattoo, hadSurgery, isPregnant, prepared, language]);

  const allOk = checks.every((item) => item.ok);

  const handleReset = () => {
    setAge("24");
    setWeight("58");
    setGender("male");
    setLastDonated("");
    setHb("");
    setHadFever(false);
    setHadTattoo(false);
    setHadSurgery(false);
    setIsPregnant(false);
    setPrepared(true);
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
        <button type="button" className="btn-secondary btn-sm" onClick={handleReset}>
          <RotateCcw size={14} aria-hidden="true" />
          {c.reset}
        </button>
      </div>

      <ErrorBanner variant="warning" message={c.disclaimer} />

      <div className="command-grid">
        <section className="surface-card card-padded">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ClipboardCheck size={18} color="var(--color-mint)" aria-hidden="true" />
            <h2 style={{ fontSize: "1.08rem" }}>{c.title}</h2>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="elig-age" className="field-label">{c.age}</label>
              <input id="elig-age" type="number" min={1} max={120} className="field-input" value={age} onChange={(e) => setAge(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="elig-weight" className="field-label">{c.weight}</label>
              <input id="elig-weight" type="number" min={1} max={250} className="field-input" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="elig-gender" className="field-label">{c.gender}</label>
              <select id="elig-gender" className="field-select" value={gender} onChange={(e) => setGender(e.target.value as "male" | "female")}>
                <option value="male">{c.male}</option>
                <option value="female">{c.female}</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="elig-last" className="field-label">{c.lastDonated}</label>
              <input id="elig-last" type="date" className="field-input" value={lastDonated} onChange={(e) => setLastDonated(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="elig-hb" className="field-label">{c.hb}</label>
              <input id="elig-hb" type="number" step="0.1" className="field-input" placeholder="e.g., 13.2" value={hb} onChange={(e) => setHb(e.target.value)} />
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
            <label className="consent-row">
              <input type="checkbox" checked={prepared} onChange={(e) => setPrepared(e.target.checked)} />
              <span style={{ fontSize: "0.87rem" }}>{c.meal}</span>
            </label>
          </div>
        </section>

        <section className="surface-card card-padded">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <StatusBadge tone={allOk ? "mint" : "amber"} label={allOk ? c.readyBadge : c.waitBadge} />
          </div>

          <h2 style={{ fontSize: "1.18rem", color: allOk ? "var(--color-mint)" : "var(--color-amber)" }}>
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
        </section>
      </div>
    </AppLayout>
  );
}
