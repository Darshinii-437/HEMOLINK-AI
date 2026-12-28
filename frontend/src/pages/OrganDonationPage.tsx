import { ExternalLink, Sprout } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useI18n } from "../i18n/I18nContext";

const ORGAN_CARDS = {
  en: [
    {
      title: "Types of Organ Donation",
      items: [
        "Living Donation: Permitted under Indian law (THOTA) for specific organs/tissues (such as a kidney or partial liver) with strict medical and authorization committee oversight.",
        "Deceased (Cadaveric) Donation: Organs and tissues donated after certified brain-stem death or circulatory death with informed family consent.",
        "Tissue Donation: Corneas, skin, bone, and heart valves donated under hospital eye/tissue bank protocols.",
      ],
    },
    {
      title: "Legal & Documentation Guidance (India)",
      items: [
        "Governed by the Transplantation of Human Organs and Tissues Act (THOTA), 1994 and amendments.",
        "Commercial trading or monetary exchange for human organs is strictly illegal and punishable under law.",
        "Share your pledge decision with your immediate family, as family consent is central during deceased donation.",
      ],
    },
    {
      title: "General Registration & Procedure",
      items: [
        "Read official eligibility and awareness material published by government authorities.",
        "Submit an official donor pledge through authorized registries (e.g., Form 7 under THOTA rules where applicable).",
        "Keep your donor card accessible and inform close family members.",
      ],
    },
    {
      title: "Authorized Organizations",
      items: [
        "NOTTO — National Organ & Tissue Transplant Organisation (MoHFW, India).",
        "ROTTO — Regional Organ & Tissue Transplant Organisations.",
        "SOTTO — State Organ & Tissue Transplant Organisations (e.g., TRANSTAN in Tamil Nadu).",
      ],
    },
  ],
  ta: [
    {
      title: "உறுப்பு தான வகைகள்",
      items: [
        "உயிருள்ள தானம்: THOTA சட்டத்தின் கீழ் மருத்துவ மற்றும் அதிகார குழு அனுமதியுடன் சிறுநீரகம் அல்லது பகுதி கல்லீரல் போன்ற குறிப்பிட்ட உறுப்புகள்.",
        "மரணத்திற்குப் பின் தானம்: மூளைச்சாவு அல்லது இதயத் துடிப்பு நின்ற பின் குடும்ப அனுமதியுடன் உறுப்புகள் மற்றும் திசுக்கள் தானம்.",
        "திசு தானம்: கண் கருவிழி, தோல், எலும்பு மற்றும் இதய வால்வுகள் தானம்.",
      ],
    },
    {
      title: "சட்ட மற்றும் ஆவண வழிகாட்டல் (இந்தியா)",
      items: [
        "மனித உறுப்புகள் மற்றும் திசுக்கள் மாற்றுச் சட்டம் (THOTA, 1994) மூலம் ஒழுங்குபடுத்தப்படுகிறது.",
        "உறுப்பு வர்த்தகம் அல்லது பணப் பரிமாற்றம் சட்டப்படி கடுமையான குற்றமாகும்.",
        "உறுப்பு தான உறுதிமொழி முடிவை உங்கள் குடும்பத்தினருடன் பகிர்ந்து கொள்ளுங்கள்.",
      ],
    },
    {
      title: "பொதுப் பதிவு நடைமுறை",
      items: [
        "அரசு அதிகாரப்பூர்வ வழிகாட்டுதல்களைப் படிக்கவும்.",
        "அங்கீகரிக்கப்பட்ட NOTTO/ROTTO/SOTTO தளங்களில் உறுதிமொழிப் படிவம் சமர்ப்பிக்கவும்.",
        "கொடையாளர் அட்டையை பாதுகாப்பாக வைத்து குடும்பத்தினருக்குத் தெரிவிக்கவும்.",
      ],
    },
    {
      title: "அங்கீகரிக்கப்பட்ட நிறுவனங்கள்",
      items: [
        "NOTTO — தேசிய உறுப்பு மற்றும் திசு மாற்று அமைப்பு.",
        "ROTTO — பிராந்திய உறுப்பு மாற்று அமைப்புகள்.",
        "SOTTO — மாநில உறுப்பு மாற்று அமைப்புகள் (தமிழ்நாட்டில் TRANSTAN).",
      ],
    },
  ],
  hi: [
    {
      title: "अंगदान के प्रकार",
      items: [
        "जीवित अंगदान: THOTA नियमों और चिकित्सा समिति की निगरानी में किडनी या आंशिक लीवर जैसे कुछ अंग।",
        "मरणोपरांत अंगदान: प्रमाणित ब्रेन-स्टेम डेथ के बाद परिवार की सहमति से अंग व ऊतक दान।",
        "ऊतक दान: कॉर्निया, त्वचा, हड्डी और हार्ट वाल्व का दान।",
      ],
    },
    {
      title: "कानूनी और दस्तावेज़ मार्गदर्शन (भारत)",
      items: [
        "मानव अंग एवं ऊतक प्रत्यारोपण अधिनियम (THOTA, 1994) द्वारा नियंत्रित।",
        "अंगों की खरीद-बिक्री या व्यापार कानूनन सख्त अपराध है।",
        "अपने अंगदान संकल्प की जानकारी परिवार के सदस्यों को अवश्य दें।",
      ],
    },
    {
      title: "सामान्य पंजीकरण प्रक्रिया",
      items: [
        "सरकारी प्राधिकरणों द्वारा प्रकाशित जागरूकता सामग्री पढ़ें।",
        "NOTTO / ROTTO / SOTTO जैसी अधिकृत वेबसाइट पर आधिकारिक प्रतिज्ञा दर्ज करें।",
        "अपना डोनर कार्ड सुरक्षित रखें और परिवार को सूचित करें।",
      ],
    },
    {
      title: "अधिकृत संगठन",
      items: [
        "NOTTO — राष्ट्रीय अंग और ऊतक प्रत्यारोपण संगठन।",
        "ROTTO — क्षेत्रीय अंग और ऊतक प्रत्यारोपण संगठन।",
        "SOTTO — राज्य अंग और ऊतक प्रत्यारोपण संगठन।",
      ],
    },
  ],
};

export function OrganDonationPage() {
  const { language, t } = useI18n();
  const cards = ORGAN_CARDS[language];

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navOrgan")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {t("organSub")}
          </p>
        </div>
        <StatusBadge tone="teal" label={t("organAwarenessOnly")} showDot={false} />
      </div>

      <ErrorBanner variant="warning" message={t("organNotice")} />

      <div className="info-grid">
        {cards.map((card, idx) => (
          <article key={card.title} className="surface-card card-padded">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {idx === 0 && <Sprout size={18} color="var(--color-mint)" aria-hidden="true" />}
              <h2 style={{ fontSize: "1.05rem" }}>{card.title}</h2>
            </div>
            <ul className="info-list">
              {card.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {idx === 3 && (
              <div style={{ marginTop: "0.35rem" }}>
                <a
                  href="https://notto.mohfw.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary btn-sm"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  {t("organLinkLabel")}
                </a>
              </div>
            )}
          </article>
        ))}
      </div>
    </AppLayout>
  );
}
