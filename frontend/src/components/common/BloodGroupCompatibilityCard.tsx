import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Droplets } from "lucide-react";
import { useI18n } from "../../i18n/I18nContext";
import { BLOOD_GROUPS, type BloodGroup } from "../../types/domain";
import { ErrorBanner } from "./ErrorBanner";
import { StatusBadge } from "./StatusBadge";

interface CompatInfo {
  donateRbcTo: BloodGroup[];
  receiveRbcFrom: BloodGroup[];
  donatePlasmaTo: BloodGroup[];
  badge?: "universal_donor" | "universal_recipient";
}

// Standard textbook ABO/Rh educational reference table (lab cross-match ALWAYS mandatory clinically).
const COMPAT_MAP: Record<BloodGroup, CompatInfo> = {
  "O-": {
    donateRbcTo: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    receiveRbcFrom: ["O-"],
    donatePlasmaTo: ["O-", "O+"],
    badge: "universal_donor",
  },
  "O+": {
    donateRbcTo: ["O+", "A+", "B+", "AB+"],
    receiveRbcFrom: ["O-", "O+"],
    donatePlasmaTo: ["O-", "O+"],
  },
  "A-": {
    donateRbcTo: ["A-", "A+", "AB-", "AB+"],
    receiveRbcFrom: ["O-", "A-"],
    donatePlasmaTo: ["A-", "A+", "O-", "O+"],
  },
  "A+": {
    donateRbcTo: ["A+", "AB+"],
    receiveRbcFrom: ["O-", "O+", "A-", "A+"],
    donatePlasmaTo: ["A-", "A+", "O-", "O+"],
  },
  "B-": {
    donateRbcTo: ["B-", "B+", "AB-", "AB+"],
    receiveRbcFrom: ["O-", "B-"],
    donatePlasmaTo: ["B-", "B+", "O-", "O+"],
  },
  "B+": {
    donateRbcTo: ["B+", "AB+"],
    receiveRbcFrom: ["O-", "O+", "B-", "B+"],
    donatePlasmaTo: ["B-", "B+", "O-", "O+"],
  },
  "AB-": {
    donateRbcTo: ["AB-", "AB+"],
    receiveRbcFrom: ["O-", "A-", "B-", "AB-"],
    donatePlasmaTo: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  },
  "AB+": {
    donateRbcTo: ["AB+"],
    receiveRbcFrom: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    donatePlasmaTo: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    badge: "universal_recipient",
  },
};

const COPY = {
  en: {
    heading: "Blood Group Compatibility Guide (Who Can Donate to Whom)",
    sub: "Tap any blood group to see general ABO/Rh educational compatibility for Red Blood Cells (RBC) and Plasma.",
    disclaimer:
      "Educational reference chart only — never use for transfusion decisions. Licensed blood banks always perform laboratory blood grouping and cross-matching before every transfusion.",
    donateTo: "Can Donate Red Cells (RBC) To",
    receiveFrom: "Can Receive Red Cells (RBC) From",
    plasmaTo: "Can Donate Plasma To (Reversed ABO)",
    univDonor: "Universal RBC Donor (reference)",
    univRecip: "Universal RBC Recipient (reference)",
    tableColGroup: "Blood Group",
    tableColDonate: "Donates RBC To",
    tableColReceive: "Receives RBC From",
  },
  ta: {
    heading: "இரத்த வகைப் பொருத்த வழிகாட்டி (யார் யாருக்கு தானம் செய்யலாம்)",
    sub: "சிவப்பணு (RBC) மற்றும் பிளாஸ்மா பொதுப் பொருத்தத்தைப் பார்க்க ஒரு இரத்த வகையைத் தேர்ந்தெடுக்கவும்.",
    disclaimer:
      "இது கல்விப் பொதுத் தகவல் மட்டுமே — இரத்த மாற்ற முடிவுக்குப் பயன்படுத்தக் கூடாது. ஒவ்வொரு இரத்த மாற்றத்திற்கும் முன் ஆய்வக cross-match பரிசோதனை கட்டாயம்.",
    donateTo: "இரத்த சிவப்பணு (RBC) யாருக்குத் தரலாம்",
    receiveFrom: "இரத்த சிவப்பணு (RBC) யாரிடமிருந்து பெறலாம்",
    plasmaTo: "பிளாஸ்மா யாருக்குத் தரலாம் (எதிர் ABO)",
    univDonor: "அனைவருக்கும் தரும் RBC வகை (பொதுக் குறிப்பு)",
    univRecip: "அனைவரிடமும் பெறும் RBC வகை (பொதுக் குறிப்பு)",
    tableColGroup: "இரத்த வகை",
    tableColDonate: "தரலாம் (RBC)",
    tableColReceive: "பெறலாம் (RBC)",
  },
  hi: {
    heading: "रक्त समूह संगतता मार्गदर्शिका (कौन किसे रक्त दे सकता है)",
    sub: "लाल रक्त कोशिकाओं (RBC) और प्लाज्मा की सामान्य ABO/Rh जानकारी देखने के लिए किसी भी रक्त समूह पर टैप करें।",
    disclaimer:
      "यह केवल शैक्षिक संदर्भ तालिका है — ट्रांसफ्यूज़न निर्णय के लिए उपयोग न करें। हर ट्रांसफ्यूज़न से पहले अधिकृत ब्लड बैंक में लैब क्रॉस-मैच परीक्षण अनिवार्य है।",
    donateTo: "इन्हें RBC दान कर सकते हैं",
    receiveFrom: "इनसे RBC ले सकते हैं",
    plasmaTo: "इन्हें प्लाज्मा दान कर सकते हैं (विपरीत ABO)",
    univDonor: "यूनिवर्सल RBC डोनर (संदर्भ)",
    univRecip: "यूनिवर्सल RBC प्राप्तकर्ता (संदर्भ)",
    tableColGroup: "रक्त समूह",
    tableColDonate: "RBC दे सकते हैं",
    tableColReceive: "RBC ले सकते हैं",
  },
};

export function BloodGroupCompatibilityCard() {
  const { language } = useI18n();
  const c = COPY[language];
  const [selected, setSelected] = useState<BloodGroup>("O+");
  const info = COMPAT_MAP[selected];

  return (
    <section className="surface-card card-padded" aria-labelledby="compat-heading">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
        <div>
          <h2 id="compat-heading" style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Droplets size={18} color="var(--color-mint)" aria-hidden="true" />
            {c.heading}
          </h2>
          <p style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)", marginTop: "0.25rem" }}>
            {c.sub}
          </p>
        </div>
        {info.badge === "universal_donor" && <StatusBadge tone="mint" label={c.univDonor} />}
        {info.badge === "universal_recipient" && <StatusBadge tone="teal" label={c.univRecip} />}
      </div>

      <ErrorBanner variant="warning" message={c.disclaimer} />

      <div
        role="group"
        aria-label="Select blood group"
        style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}
      >
        {BLOOD_GROUPS.map((bg) => {
          const active = bg === selected;
          return (
            <button
              key={bg}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(bg)}
              className={active ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
              style={{ minWidth: 56, minHeight: 44 }}
            >
              {bg}
            </button>
          );
        })}
      </div>

      <div className="info-grid">
        <article className="info-card">
          <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-mint)" }}>
            <ArrowUpRight size={16} aria-hidden="true" />
            {c.donateTo} ({selected})
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.35rem" }}>
            {info.donateRbcTo.map((g) => (
              <StatusBadge key={g} tone="mint" label={g} showDot={false} />
            ))}
          </div>
        </article>

        <article className="info-card">
          <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-teal-bright)" }}>
            <ArrowDownLeft size={16} aria-hidden="true" />
            {c.receiveFrom} ({selected})
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.35rem" }}>
            {info.receiveRbcFrom.map((g) => (
              <StatusBadge key={g} tone="teal" label={g} showDot={false} />
            ))}
          </div>
        </article>

        <article className="info-card">
          <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-amber)" }}>
            <Droplets size={15} aria-hidden="true" />
            {c.plasmaTo} ({selected})
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.35rem" }}>
            {info.donatePlasmaTo.map((g) => (
              <StatusBadge key={g} tone="amber" label={g} showDot={false} />
            ))}
          </div>
        </article>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{c.tableColGroup}</th>
              <th>{c.tableColDonate}</th>
              <th>{c.tableColReceive}</th>
            </tr>
          </thead>
          <tbody>
            {BLOOD_GROUPS.map((bg) => (
              <tr
                key={bg}
                style={bg === selected ? { background: "rgba(66, 214, 176, 0.1)" } : undefined}
              >
                <td><strong>{bg}</strong></td>
                <td>{COMPAT_MAP[bg].donateRbcTo.join(", ")}</td>
                <td>{COMPAT_MAP[bg].receiveRbcFrom.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
