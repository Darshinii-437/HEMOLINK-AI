import { BookOpen } from "lucide-react";
import { BloodGroupCompatibilityCard } from "../components/common/BloodGroupCompatibilityCard";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { AppLayout } from "../components/layout/AppLayout";
import { useI18n } from "../i18n/I18nContext";

const CONTENT = {
  en: {
    subtitle: "Verified general educational guidance (India NBTC / e-RaktKosh / WHO references).",
    cards: [
      {
        title: "General Eligibility Criteria",
        items: [
          "Healthy adults generally aged 18–65 years.",
          "Minimum weight ~45 kg for 350 ml (~50 kg for 450 ml).",
          "Adequate haemoglobin (typically ≥ 12.5 g/dL) checked onsite.",
          "Free from active infections, fever, or disqualifying recent procedures.",
        ],
      },
      {
        title: "Required Documents",
        items: [
          "Valid government-issued photo ID (e.g., Aadhaar, Passport, Driving Licence, Voter ID).",
          "Donor registration form completed honestly onsite.",
        ],
      },
      {
        title: "Donation Procedure",
        items: [
          "1. Registration & photo ID check.",
          "2. Confidential medical history & brief physical check (pulse, BP, Hb).",
          "3. Sterile single-use collection (~10–15 minutes).",
          "4. Supervised rest (10–15 minutes) with refreshments.",
        ],
      },
      {
        title: "Before & After Care",
        items: [
          "Before: Hydrate well, eat a balanced meal, sleep well, avoid alcohol.",
          "After: Keep bandage dry for several hours, drink extra fluids, avoid heavy lifting or strenuous exercise that day.",
        ],
      },
      {
        title: "Typical Donation Frequency",
        items: [
          "Whole blood: commonly every 90 days (males) / 120 days (females) under Indian NBTC guidance.",
          "Component donations (platelets/plasma) follow shorter facility-assessed intervals.",
        ],
      },
      {
        title: "Frequently Asked Questions",
        items: [
          "Does donation hurt? Typically a brief pinch like a standard blood test.",
          "Are needles reused? No — licensed centres strictly use sterile, single-use kits.",
          "Can AI confirm my eligibility? No — only authorized medical personnel can approve donation.",
        ],
      },
    ],
  },
  ta: {
    subtitle: "சரிபார்க்கப்பட்ட பொது இரத்ததான வழிகாட்டுதல்கள் (NBTC இந்தியா / WHO).",
    cards: [
      {
        title: "பொதுத் தகுதி அளவுகோல்கள்",
        items: [
          "18–65 வயதுடைய ஆரோக்கியமான பெரியவர்கள்.",
          "குறைந்தது 45 கிலோ எடை (450 மி.லி.க்கு ~50 கிலோ).",
          "ஹீமோகுளோபின் பொதுவாக ≥ 12.5 g/dL.",
          "காய்ச்சல் அல்லது தொற்று இல்லாமல் இருப்பது அவசியம்.",
        ],
      },
      {
        title: "தேவையான ஆவணங்கள்",
        items: [
          "செல்லுபடியாகும் அரசு புகைப்பட அடையாள அட்டை.",
          "நேர்மையாக நிரப்பப்பட்ட கொடையாளர் பதிவுப் படிவம்.",
        ],
      },
      {
        title: "இரத்ததான நடைமுறை",
        items: [
          "1. பதிவு மற்றும் அடையாளச் சரிபார்ப்பு.",
          "2. இரகசிய மருத்துவப் பரிசோதனை (நாடி, இரத்த அழுத்தம், Hb).",
          "3. ஒருமுறை பயன்படுத்தும் ஊசி மூலம் சேகரிப்பு (~10–15 நிமிடம்).",
          "4. சிறிது நேர ஓய்வு மற்றும் பானம்.",
        ],
      },
      {
        title: "தானத்திற்கு முன் & பின் கவனிப்பு",
        items: [
          "முன்: நன்கு தண்ணீர் குடித்து, சரிவிகித உணவு அருந்தவும்.",
          "பின்: திரவ உணவுகளை அதிகமாக எடுத்துக்கொண்டு அன்று கடுமையான வேலைகளைத் தவிர்க்கவும்.",
        ],
      },
    ],
  },
  hi: {
    subtitle: "सत्यापित सामान्य शैक्षिक दिशानिर्देश (NBTC भारत / WHO संदर्भ)।",
    cards: [
      {
        title: "सामान्य पात्रता मानदंड",
        items: [
          "18–65 वर्ष के स्वस्थ वयस्क।",
          "न्यूनतम वजन ~45 किग्रा (450 मि.ली. के लिए ~50 किग्रा)।",
          "सामान्य हीमोग्लोबिन (≥ 12.5 g/dL)।",
          "किसी सक्रिय संक्रमण या बुखार से मुक्त।",
        ],
      },
      {
        title: "आवश्यक दस्तावेज़",
        items: [
          "वैध सरकारी फोटो पहचान पत्र (आधार, पासपोर्ट, ड्राइविंग लाइसेंस आदि)।",
          "केंद्र पर सही-सही भरा गया दाता पंजीकरण फॉर्म।",
        ],
      },
      {
        title: "रक्तदान प्रक्रिया",
        items: [
          "1. पंजीकरण और पहचान जांच।",
          "2. गोपनीय चिकित्सा जांच (रक्तचाप, नाड़ी, Hb)।",
          "3. सुरक्षित एकल-उपयोग संग्रह (~10–15 मिनट)।",
          "4. जलपान के साथ 10–15 मिनट विश्राम।",
        ],
      },
      {
        title: "पहले और बाद की देखभाल",
        items: [
          "पहले: पर्याप्त पानी पिएं और संतुलित भोजन लें।",
          "बाद में: अधिक तरल पदार्थ लें और उस दिन भारी व्यायाम या वजन उठाने से बचें।",
        ],
      },
    ],
  },
};

export function EducationPage() {
  const { language, t } = useI18n();
  const data = CONTENT[language];

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navEducation")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {data.subtitle}
          </p>
        </div>
        <BookOpen size={22} color="var(--color-mint)" aria-hidden="true" />
      </div>

      <ErrorBanner variant="warning" message={t("medicalSafetyNotice")} />

      <BloodGroupCompatibilityCard />

      <div className="info-grid">
        {data.cards.map((card) => (
          <article key={card.title} className="surface-card card-padded">
            <h2 style={{ fontSize: "1.06rem", color: "var(--color-mint)" }}>{card.title}</h2>
            <ul className="info-list">
              {card.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </AppLayout>
  );
}
