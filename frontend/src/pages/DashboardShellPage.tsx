import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Droplets,
  HeartHandshake,
  MapPin,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import { StatusBadge, type BadgeTone } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import {
  getExpiryReport,
  getMyDonorProfile,
  listBloodRequests,
  listBloodUnitsFefo,
  listNotifications,
  listVerifiedFacilities,
  saveMyDonorProfile,
  sendAssistantMessage,
} from "../services/platformApi";
import type { LanguageCode, UserRole } from "../types/auth";
import {
  BLOOD_GROUPS,
  type BloodRequest,
  type BloodUnitView,
  type DonorProfile,
  type ExpiryReport,
  type FacilitySummary,
  type RequestStatus,
} from "../types/domain";

interface DashboardShellPageProps {
  role: UserRole;
}

const REQ_TONE: Record<RequestStatus, BadgeTone> = {
  created: "neutral",
  searching: "teal",
  notification_sent: "amber",
  response_received: "mint",
  confirmed: "mint",
  fulfilled: "mint",
  cancelled: "neutral",
  expired: "red",
};

function AnimatedValue({ value, emptyLabel = "—" }: { value: number; emptyLabel?: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (value <= 0) {
      setShown(0);
      return;
    }
    let current = 0;
    const step = Math.max(1, Math.ceil(value / 14));
    const timer = window.setInterval(() => {
      current += step;
      if (current >= value) {
        setShown(value);
        window.clearInterval(timer);
      } else {
        setShown(current);
      }
    }, 30);
    return () => window.clearInterval(timer);
  }, [value]);

  if (value <= 0) {
    return <span style={{ color: "var(--color-text-muted)" }}>{emptyLabel}</span>;
  }
  return <>{shown}</>;
}

function getGreetingKey(): "greetingMorning" | "greetingAfternoon" | "greetingEvening" {
  const hr = new Date().getHours();
  if (hr < 12) return "greetingMorning";
  if (hr < 17) return "greetingAfternoon";
  return "greetingEvening";
}

export function DashboardShellPage({ role }: DashboardShellPageProps) {
  const { profile, getToken } = useAuth();
  const { language, t } = useI18n();

  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [facilities, setFacilities] = useState<FacilitySummary[]>([]);
  const [units, setUnits] = useState<BloodUnitView[]>([]);
  const [expiry, setExpiry] = useState<ExpiryReport | null>(null);
  const [donor, setDonor] = useState<DonorProfile | null>(null);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [aiQuery, setAiQuery] = useState("");
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiReplyLang, setAiReplyLang] = useState<LanguageCode>(language);
  const [aiWebSources, setAiWebSources] = useState<Array<{ title: string; url: string }>>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);

  const stopQuickVoice = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setAiSpeaking(false);
  };

  const speakQuickReply = () => {
    if (!aiReply || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    stopQuickVoice();
    const utter = new SpeechSynthesisUtterance(aiReply.replace(/\*\*/g, "").replace(/`/g, ""));
    const targetCode = aiReplyLang === "ta" ? "ta-IN" : aiReplyLang === "hi" ? "hi-IN" : "en-IN";
    utter.lang = targetCode;
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const base = targetCode.split("-")[0];
    const matched =
      voices.find((v) => v.lang.toLowerCase() === targetCode.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(base));
    if (matched) utter.voice = matched;
    utter.onend = () => setAiSpeaking(false);
    utter.onerror = () => setAiSpeaking(false);
    setAiSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => () => stopQuickVoice(), []);

  const isFacility = role === "blood_bank" || role === "hospital" || role === "admin";

  const loadDashboard = useCallback(async () => {
    const [reqs, facs, notifs, inv] = await Promise.all([
      listBloodRequests(getToken).catch(() => []),
      listVerifiedFacilities(getToken).catch(() => []),
      listNotifications(getToken).catch(() => []),
      listBloodUnitsFefo(getToken).catch(() => []),
    ]);
    setRequests(reqs);
    setFacilities(facs);
    setUnreadAlerts(notifs.filter((n) => !n.readAt).length);
    setUnits(inv);

    if (isFacility) {
      getExpiryReport(getToken).then(setExpiry).catch(() => {});
    }
    if (role === "donor") {
      getMyDonorProfile(getToken).then(setDonor).catch(() => {});
    }
  }, [getToken, isFacility, role]);

  useEffect(() => {
    void loadDashboard();
    const timer = window.setInterval(() => {
      void loadDashboard();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadDashboard]);

  const activeRequests = requests.filter(
    (r) => r.status !== "fulfilled" && r.status !== "cancelled" && r.status !== "expired"
  );
  const availableUnits = units.filter((u) => u.status === "available");
  const atRiskCount = (expiry?.criticalCount ?? 0) + (expiry?.expiredCount ?? 0);

  const countsByGroup = BLOOD_GROUPS.reduce<Record<string, number>>((acc, g) => {
    acc[g] = availableUnits.filter((u) => u.bloodGroup === g).length;
    return acc;
  }, {});

  const totalExpiryTracked =
    (expiry?.availableOkCount ?? 0) +
    (expiry?.warningCount ?? 0) +
    (expiry?.criticalCount ?? 0) +
    (expiry?.expiredCount ?? 0);
  const healthyPct =
    totalExpiryTracked > 0
      ? Math.round(((expiry?.availableOkCount ?? 0) / totalExpiryTracked) * 100)
      : 100;

  const handleQuickAi = async (e: FormEvent) => {
    e.preventDefault();
    const q = aiQuery.trim();
    if (!q || aiBusy) return;
    stopQuickVoice();
    setAiBusy(true);
    setAiQuery("");
    try {
      const resp = await sendAssistantMessage(getToken, {
        message: q,
        language,
        currentModule: `/dashboard/${role}`,
      });
      setAiReply(resp.reply);
      setAiReplyLang(resp.language);
      const rawSources = resp.data?.webSources;
      setAiWebSources(
        Array.isArray(rawSources)
          ? rawSources.filter(
              (s): s is { title: string; url: string } =>
                Boolean(s) && typeof (s as { url?: unknown }).url === "string"
            )
          : []
      );
    } catch {
      setAiReply("Could not reach the assistant right now. Try opening the AI drawer.");
      setAiReplyLang("en");
      setAiWebSources([]);
    } finally {
      setAiBusy(false);
    }
  };

  const toggleDonorAvailability = async () => {
    if (!donor) return;
    const next =
      donor.availabilityStatus === "available"
        ? "temporarily_unavailable"
        : "available";
    const updated = await saveMyDonorProfile(getToken, {
      bloodGroup: donor.bloodGroup,
      city: donor.city,
      area: donor.area ?? undefined,
      availabilityStatus: next,
      consentContact: donor.consentContact,
      consentEmergencyAlerts: donor.consentEmergencyAlerts,
      consentLocationSharing: donor.consentLocationSharing,
      lastDonatedDate: donor.lastDonatedDate ?? undefined,
    });
    setDonor(updated);
  };

  return (
    <AppLayout>
      <div className="dashboard-hero-banner">
        <div style={{ maxWidth: 560 }}>
          <h1 style={{ fontSize: "clamp(1.5rem, 2.8vw, 2.15rem)" }}>
            {t(getGreetingKey())}, {profile?.displayName}
          </h1>
          <p style={{ color: "var(--color-text-secondary)", marginTop: "0.35rem", fontSize: "0.94rem" }}>
            {t("dashSubtitle")}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
          <Link to="/facilities" className="btn-secondary btn-sm">
            <MapPin size={14} aria-hidden="true" />
            {t("nearbyBanks")}
          </Link>
          <Link to="/requests" className="btn-primary btn-sm">
            <Activity size={14} aria-hidden="true" />
            {t("emergencyRequestBtn")}
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Tiles */}
      <section className="kpi-strip" aria-label="Key Metrics">
        <article className="kpi-tile">
          <span className="kpi-label">
            {t("kpiActiveRequests")}
            <Activity size={15} color="var(--color-blood-red-text)" aria-hidden="true" />
          </span>
          <span className="kpi-number"><AnimatedValue value={activeRequests.length} /></span>
          <span className="kpi-sub">
            {requests.length > 0 ? `${requests.length} total` : "No active requests yet"}
          </span>
        </article>

        <article className="kpi-tile">
          <span className="kpi-label">
            {t("kpiAvailableUnits")}
            <Droplets size={15} color="var(--color-mint)" aria-hidden="true" />
          </span>
          <span className="kpi-number" style={{ color: "var(--color-mint)" }}>
            <AnimatedValue value={availableUnits.length} />
          </span>
          <span className="kpi-sub">
            {availableUnits.length > 0 ? "FEFO tracked" : "Awaiting bank stock updates"}
          </span>
        </article>

        <article className="kpi-tile">
          <span className="kpi-label">
            {t("kpiVerifiedFacilities")}
            <MapPin size={15} color="var(--color-teal-bright)" aria-hidden="true" />
          </span>
          <span className="kpi-number"><AnimatedValue value={facilities.length} /></span>
          <span className="kpi-sub">
            {facilities.length > 0 ? t("nearbyBanks") : "No banks registered yet"}
          </span>
        </article>

        <article className="kpi-tile">
          <span className="kpi-label">
            {isFacility ? t("kpiExpiryAlerts") : t("kpiUnreadAlerts")}
            {isFacility ? (
              <AlertTriangle size={15} color="var(--color-amber)" aria-hidden="true" />
            ) : (
              <Bell size={15} color="var(--color-amber)" aria-hidden="true" />
            )}
          </span>
          <span
            className="kpi-number"
            style={{
              color: (isFacility ? atRiskCount : unreadAlerts) > 0
                ? "var(--color-amber)"
                : "var(--color-white)",
            }}
          >
            <AnimatedValue value={isFacility ? atRiskCount : unreadAlerts} />
          </span>
          <span className="kpi-sub">
            {(isFacility ? atRiskCount : unreadAlerts) > 0 ? t("navNotifications") : "All clear"}
          </span>
        </article>
      </section>

      {/* Main Bento Command Row */}
      <section className="command-grid">
        <article className="surface-card card-padded">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <h2 style={{ fontSize: "1.12rem" }}>{t("stockOverviewTitle")}</h2>
              <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
                {t("stockOverviewSub")}
              </p>
            </div>
            <StatusBadge tone="mint" label={t("liveDataBadge")} />
          </div>

          <div className="blood-group-grid">
            {BLOOD_GROUPS.map((bg) => (
              <div key={bg} className="bg-tile">
                <span className="bg-tile-code">{bg}</span>
                <span className="bg-tile-count" style={{ color: countsByGroup[bg] > 0 ? "var(--color-mint)" : "var(--color-text-muted)" }}>
                  {countsByGroup[bg] > 0
                    ? `${countsByGroup[bg]} ${countsByGroup[bg] === 1 ? "unit" : "units"}`
                    : "No data"}
                </span>
              </div>
            ))}
          </div>

          {isFacility && (
            <div className="donut-wrap" style={{ paddingTop: "0.5rem", borderTop: "1px solid var(--color-border)" }}>
              <svg width="96" height="96" viewBox="0 0 100 100" aria-label={`Stock health ${healthyPct}%`}>
                <circle cx="50" cy="50" r="38" fill="none" stroke="#1b2f2a" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke={atRiskCount > 0 ? "#E9AD49" : "#42D6B0"}
                  strokeWidth="10"
                  strokeDasharray={`${(healthyPct / 100) * 239} 239`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="54" textAnchor="middle" fill="#F4F8F6" fontSize="18" fontWeight="700">
                  {healthyPct}%
                </text>
              </svg>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.84rem" }}>
                <strong>{t("fefoHealthTitle")}</strong>
                <span style={{ color: "var(--color-text-secondary)" }}>
                  Healthy: {expiry?.availableOkCount ?? 0} · Warning: {expiry?.warningCount ?? 0} · Critical: {expiry?.criticalCount ?? 0} · Expired: {expiry?.expiredCount ?? 0}
                </span>
                <Link to="/expiry" style={{ fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                  Open Expiry Monitor <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {role === "donor" && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
                padding: "0.95rem 1rem",
                borderRadius: "var(--radius-sm)",
                background: "rgba(7, 59, 50, 0.35)",
                border: "1px solid var(--color-border-strong)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <HeartHandshake size={20} color="var(--color-mint)" aria-hidden="true" />
                <div>
                  <strong style={{ fontSize: "0.92rem" }}>
                    {donor
                      ? `${donor.bloodGroup} · ${donor.city} (${donor.availabilityStatus.replace(/_/g, " ")})`
                      : t("donorSetupTitle")}
                  </strong>
                  <p style={{ fontSize: "0.78rem", color: "var(--color-text-secondary)" }}>
                    {donor
                      ? t("availabilityDisclaimer")
                      : t("donorSetupSub")}
                  </p>
                </div>
              </div>
              {donor ? (
                <button type="button" className="btn-secondary btn-sm" onClick={() => void toggleDonorAvailability()}>
                  {donor.availabilityStatus === "available" ? t("setUnavailable") : t("markAvailable")}
                </button>
              ) : (
                <Link to="/donor" className="btn-primary btn-sm">{t("donorSetupBtn")}</Link>
              )}
            </div>
          )}
        </article>

        {/* Inline AI Assistant Panel */}
        <article className="surface-card card-padded">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="pillar-icon" aria-hidden="true">
              <Bot size={18} />
            </span>
            <div>
              <h2 style={{ fontSize: "1.08rem" }}>{t("assistantTitle")}</h2>
              <p style={{ fontSize: "0.76rem", color: "var(--color-text-muted)" }}>
                Ask anything about stock, requests, or donation
              </p>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 120,
              padding: "0.9rem",
              borderRadius: "var(--radius-sm)",
              background: "#06100e",
              border: "1px solid var(--color-border)",
              fontSize: "0.86rem",
              color: aiReply ? "var(--color-white)" : "var(--color-text-secondary)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "0.65rem",
            }}
          >
            <span>{aiReply ?? t("assistantQuickHint")}</span>
            {aiWebSources.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                {aiWebSources.map((ws) => (
                  <a
                    key={ws.url}
                    href={ws.url}
                    target="_blank"
                    rel="noreferrer"
                    className="prompt-chip"
                    style={{ fontSize: "0.72rem", textDecoration: "none" }}
                  >
                    {ws.title} ↗
                  </a>
                ))}
              </div>
            )}
            {aiReply && (
              <div>
                <button
                  type="button"
                  className={aiSpeaking ? "btn-danger btn-sm" : "prompt-chip"}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                  onClick={() => (aiSpeaking ? stopQuickVoice() : speakQuickReply())}
                >
                  {aiSpeaking ? (
                    <>
                      <Square size={11} fill="currentColor" aria-hidden="true" /> Stop Voice
                    </>
                  ) : (
                    <>
                      <Volume2 size={13} aria-hidden="true" /> Listen
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleQuickAi} style={{ display: "flex", gap: "0.5rem" }}>
            <input
              className="field-input"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder={
                language === "ta"
                  ? "தமிழ் / Tanglish / EN..."
                  : language === "hi"
                    ? "हिंदी / Hinglish / EN..."
                    : "Ask in EN, Tamil, or Hindi..."
              }
              disabled={aiBusy}
            />
            <button type="submit" className="btn-primary btn-sm" disabled={aiBusy || !aiQuery.trim()} aria-label={t("assistantSend")}>
              <Send size={15} aria-hidden="true" />
            </button>
          </form>
        </article>
      </section>

      {/* Emergency Requests Feed */}
      <section className="surface-card card-padded">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <h2 style={{ fontSize: "1.1rem" }}>{t("recentRequestsTitle")}</h2>
          <Link to="/requests" style={{ fontSize: "0.84rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
            {t("viewAll")} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="empty-state">
            <p>{t("noRequestsEmpty")}</p>
            <Link to="/requests" className="btn-secondary btn-sm">{t("createRequestBtn")}</Link>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Blood Group</th>
                  <th>Hospital</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Freshness</th>
                </tr>
              </thead>
              <tbody>
                {requests.slice(0, 5).map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.unitsNeeded}× {r.bloodGroup}</strong> ({r.componentCode})</td>
                    <td>{r.hospitalName}, {r.city}</td>
                    <td>
                      <StatusBadge
                        tone={r.urgency === "critical" ? "red" : "amber"}
                        label={r.urgency}
                        showDot={false}
                      />
                    </td>
                    <td>
                      <StatusBadge tone={REQ_TONE[r.status]} label={r.status.replace(/_/g, " ")} />
                    </td>
                    <td style={{ fontSize: "0.78rem", color: "var(--color-text-secondary)" }}>
                      {r.dataFreshnessNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppLayout>
  );
}
