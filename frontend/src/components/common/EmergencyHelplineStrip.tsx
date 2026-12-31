import { ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import { useI18n } from "../../i18n/I18nContext";

const HELPLINES = {
  en: {
    title: "24/7 Emergency Blood & Medical Helplines (India)",
    sub: "If no matching stock is listed right now, dial immediately or check the official e-RaktKosh portal.",
    amb: "108 Ambulance",
    health: "104 Health Info",
    nat: "112 Emergency",
    erakt: "e-RaktKosh Portal",
  },
  ta: {
    title: "24/7 அவசர இரத்த மற்றும் மருத்துவ உதவி எண்கள்",
    sub: "தற்போது இருப்பு இல்லையெனில் உடனடியாக அழைக்கவும் அல்லது அதிகாரப்பூர்வ e-RaktKosh தளத்தைப் பார்க்கவும்.",
    amb: "108 ஆம்புலன்ஸ்",
    health: "104 மருத்துவ உதவி",
    nat: "112 அவசரம்",
    erakt: "e-RaktKosh தளம்",
  },
  hi: {
    title: "24/7 आपातकालीन रक्त और चिकित्सा हेल्पलाइन (भारत)",
    sub: "यदि अभी स्टॉक उपलब्ध नहीं है, तो तुरंत कॉल करें या आधिकारिक e-RaktKosh पोर्टल देखें।",
    amb: "108 एम्बुलेंस",
    health: "104 स्वास्थ्य सेवा",
    nat: "112 आपातकाल",
    erakt: "e-RaktKosh पोर्टल",
  },
};

export function EmergencyHelplineStrip() {
  const { language } = useI18n();
  const c = HELPLINES[language];

  return (
    <section
      className="surface-card card-padded helpline-strip"
      aria-label={c.title}
      style={{ borderColor: "rgba(184, 50, 69, 0.42)" }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
        <ShieldAlert size={18} color="var(--color-blood-red-text)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <div>
          <strong style={{ fontSize: "0.94rem" }}>{c.title}</strong>
          <p style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)", marginTop: "0.15rem" }}>
            {c.sub}
          </p>
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        <a href="tel:108" className="btn-danger btn-sm" style={{ minHeight: 42 }}>
          <PhoneCall size={14} aria-hidden="true" />
          {c.amb}
        </a>
        <a href="tel:104" className="btn-secondary btn-sm" style={{ minHeight: 42 }}>
          <PhoneCall size={14} aria-hidden="true" />
          {c.health}
        </a>
        <a href="tel:112" className="btn-secondary btn-sm" style={{ minHeight: 42 }}>
          <PhoneCall size={14} aria-hidden="true" />
          {c.nat}
        </a>
        <a
          href="https://eraktkosh.mohfw.gov.in/"
          target="_blank"
          rel="noreferrer"
          className="btn-secondary btn-sm"
          style={{ minHeight: 42 }}
        >
          <ExternalLink size={14} aria-hidden="true" />
          {c.erakt}
        </a>
      </div>
    </section>
  );
}
