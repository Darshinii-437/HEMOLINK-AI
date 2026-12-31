import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Activity,
  Bell,
  BookOpen,
  Bot,
  ClipboardCheck,
  Clock,
  Contrast,
  Droplets,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  MapPin,
  ShieldCheck,
  Sprout,
  Square,
  Volume2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useAccessibility } from "../../context/AccessibilityContext";
import { useAuth } from "../../context/AuthContext";
import { LANGUAGE_OPTIONS, useI18n } from "../../i18n/I18nContext";
import { listNotifications } from "../../services/platformApi";
import { ROLE_LABELS, type LanguageCode } from "../../types/auth";
import { UnifiedAssistantDrawer } from "../assistant/UnifiedAssistantDrawer";
import { HemoLinkLogo } from "../brand/HemoLinkLogo";
import { StatusBadge } from "../common/StatusBadge";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { profile, signOut, getToken } = useAuth();
  const { language, setLanguage, t, speechLang } = useI18n();
  const {
    fontScale,
    cycleFontScale,
    highContrast,
    toggleHighContrast,
    lowDataMode,
    toggleLowDataMode,
    isOnline,
    readingPage,
    readPageAloud,
    stopReadingPage,
  } = useAccessibility();
  const location = useLocation();
  const [aiOpen, setAiOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const role = profile?.verifiedRole ?? "donor";
  const initials = (profile?.displayName ?? "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  useEffect(() => {
    let active = true;
    const fetchUnread = () => {
      listNotifications(getToken)
        .then((items) => {
          if (active) {
            setUnreadCount(items.filter((n) => !n.readAt).length);
          }
        })
        .catch(() => {
          // Non-blocking badge fetch
        });
    };
    fetchUnread();
    const timer = window.setInterval(fetchUnread, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [getToken, location.pathname]);

  const isOrgPortal = role === "hospital" || role === "blood_bank";
  const navItems = [
    { to: `/dashboard/${role}`, label: t("navOverview"), icon: LayoutDashboard, show: true },
    { to: "/donor", label: t("navDonor"), icon: HeartHandshake, show: role === "donor" },
    { to: "/eligibility", label: t("navEligibility"), icon: ClipboardCheck, show: !isOrgPortal },
    { to: "/requests", label: t("navRequests"), icon: Activity, show: true },
    {
      to: "/inventory",
      label: t("navInventory"),
      icon: Droplets,
      show: role === "blood_bank" || role === "hospital" || role === "admin",
    },
    {
      to: "/expiry",
      label: t("navExpiry"),
      icon: Clock,
      show: role === "blood_bank" || role === "hospital" || role === "admin",
    },
    { to: "/facilities", label: t("navFacilities"), icon: MapPin, show: true },
    { to: "/notifications", label: t("navNotifications"), icon: Bell, show: true, badge: unreadCount },
    { to: "/education", label: t("navEducation"), icon: BookOpen, show: !isOrgPortal },
    { to: "/organ-donation", label: t("navOrgan"), icon: Sprout, show: !isOrgPortal },
    { to: "/admin", label: t("navAdmin"), icon: ShieldCheck, show: role === "admin" },
  ].filter((item) => item.show);

  return (
    <div className="page-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="top-nav">
        <HemoLinkLogo size={32} subtitle={ROLE_LABELS[role]} />
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <select
            aria-label="Language"
            className="lang-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          <Link
            to="/profile"
            title="Account settings"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              color: "var(--color-white)",
              textDecoration: "none",
              padding: "0.2rem 0.4rem",
              borderRadius: "9999px",
            }}
          >
            <div className="avatar-circle" style={{ width: 32, height: 32, fontSize: "0.78rem" }} aria-hidden="true">
              {profile?.photoUrl ? (
                <img src={profile.photoUrl} alt="" referrerPolicy="no-referrer" />
              ) : (
                initials
              )}
            </div>
            <span className="hide-mobile" style={{ fontSize: "0.84rem", fontWeight: 600 }}>
              {profile?.displayName}
            </span>
          </Link>

          <button type="button" className="btn-secondary btn-sm" onClick={() => void signOut()}>
            <LogOut size={14} aria-hidden="true" />
            {t("signOut")}
          </button>
        </div>
      </header>

      <div className="a11y-toolbar" role="region" aria-label="Accessibility and display controls">
        <div className="a11y-group">
          <button
            type="button"
            className="a11y-chip"
            onClick={() => cycleFontScale("down")}
            disabled={fontScale === "normal"}
            aria-label="Decrease text size"
          >
            A−
          </button>
          <button
            type="button"
            className="a11y-chip"
            onClick={() => cycleFontScale("reset")}
            aria-label="Reset text size"
          >
            A
          </button>
          <button
            type="button"
            className="a11y-chip"
            onClick={() => cycleFontScale("up")}
            disabled={fontScale === "xlarge"}
            aria-label="Increase text size"
          >
            A+
          </button>
        </div>

        <div className="a11y-group">
          <button
            type="button"
            className={`a11y-chip ${highContrast ? "a11y-chip--active" : ""}`}
            aria-pressed={highContrast}
            onClick={toggleHighContrast}
          >
            <Contrast size={13} aria-hidden="true" />
            <span>High Contrast</span>
          </button>
          <button
            type="button"
            className={`a11y-chip ${lowDataMode ? "a11y-chip--active" : ""}`}
            aria-pressed={lowDataMode}
            onClick={toggleLowDataMode}
          >
            <Wifi size={13} aria-hidden="true" />
            <span>Low-Data Mode</span>
          </button>
          <button
            type="button"
            className={`a11y-chip ${readingPage ? "a11y-chip--active" : ""}`}
            onClick={() => (readingPage ? stopReadingPage() : readPageAloud(speechLang))}
            aria-label={readingPage ? "Stop reading page aloud" : "Read page aloud"}
          >
            {readingPage ? <Square size={11} fill="currentColor" aria-hidden="true" /> : <Volume2 size={13} aria-hidden="true" />}
            <span>{readingPage ? "Stop Audio" : "Read Page"}</span>
          </button>
        </div>
      </div>

      {!isOnline && (
        <div className="banner banner--warning" role="alert" style={{ margin: "0.75rem 1.25rem 0" }}>
          <WifiOff size={16} aria-hidden="true" />
          <span>
            You are offline. Static guides (Blood Group Compatibility, Donation Education, Eligibility Self-Check, Organ Awareness, and Emergency Helplines) remain available.
          </span>
        </div>
      )}

      <div className="dashboard-layout">
        <aside className="sidebar" aria-label="Primary Navigation">
          <nav className="sidebar-nav">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? "page" : undefined}
                  className={`sidebar-link ${isActive ? "sidebar-link--active" : ""}`}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <StatusBadge tone="red" label={String(item.badge)} showDot={false} />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div
            style={{
              marginTop: "auto",
              padding: "0.85rem",
              borderRadius: "var(--radius-sm)",
              background: "rgba(7, 59, 50, 0.25)",
              border: "1px solid var(--color-border)",
              fontSize: "0.74rem",
              color: "var(--color-text-muted)",
            }}
          >
            {t("medicalSafetyNotice")}
          </div>
        </aside>

        <main id="main-content" tabIndex={-1} className="dashboard-content">
          {children}
        </main>
      </div>

      <button
        type="button"
        className="ai-fab"
        onClick={() => setAiOpen(true)}
        aria-label={t("assistantTitle")}
      >
        <Bot size={19} aria-hidden="true" />
        <span>AI Assistant</span>
      </button>

      <UnifiedAssistantDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        currentModule={location.pathname}
      />
    </div>
  );
}
