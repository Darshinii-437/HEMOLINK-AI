import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  Activity,
  Bot,
  Clock,
  Droplets,
  HeartHandshake,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { GoogleSignInButton } from "../components/auth/GoogleSignInButton";
import { HemoLinkLogo } from "../components/brand/HemoLinkLogo";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { LoadingScreen } from "../components/common/LoadingScreen";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { LANGUAGE_OPTIONS, useI18n } from "../i18n/I18nContext";
import type { LanguageCode } from "../types/auth";

function resolveDestination(
  accountStatus: string,
  onboardingCompleted: boolean,
  verifiedRole: string | null | undefined,
  fromPath?: string
): string {
  if (accountStatus === "suspended" || accountStatus === "deactivated") {
    return "/account-restricted";
  }
  if (accountStatus === "onboarding_required" || !onboardingCompleted) {
    return "/onboarding";
  }
  if (
    accountStatus === "pending_verification" ||
    accountStatus === "verification_rejected"
  ) {
    return "/verification-pending";
  }
  if (fromPath && fromPath.startsWith("/")) {
    return fromPath;
  }
  return verifiedRole ? `/dashboard/${verifiedRole}` : "/onboarding";
}

export function LoginPage() {
  const {
    status,
    profile,
    firebaseUser,
    error,
    firebaseEnv,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
    refreshSession,
    signOut,
    clearError,
  } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "reset">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  if (status === "initializing" || status === "syncing_backend") {
    return (
      <LoadingScreen
        message={
          status === "syncing_backend"
            ? "Signing you in securely..."
            : "Loading HEMO LINK AI..."
        }
      />
    );
  }

  if (status === "authenticated" && firebaseUser && profile) {
    const dest = resolveDestination(
      profile.accountStatus,
      profile.onboardingCompleted,
      profile.verifiedRole,
      fromPath
    );
    return <Navigate to={dest} replace />;
  }

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSent(false);
    clearError();

    if (!email.trim() || !email.includes("@")) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    if (authMode === "reset") {
      setSubmitting(true);
      try {
        const ok = await resetPassword?.(email.trim());
        if (ok) {
          setResetSent(true);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (authMode === "signup" && fullName.trim().length < 2) {
      setLocalError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === "signup") {
        await registerWithEmail?.(fullName.trim(), email.trim(), password);
      } else {
        await signInWithEmail?.(email.trim(), password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeError = localError ?? error;

  return (
    <div className="page-shell">
      <header className="top-nav">
        <HemoLinkLogo size={34} />
        <nav className="top-nav-links" aria-label="Platform">
          <a href="#features" style={{ color: "var(--color-text-secondary)" }}>Features</a>
          <a href="#features" style={{ color: "var(--color-text-secondary)" }}>Blood Banks</a>
          <a href="#features" style={{ color: "var(--color-text-secondary)" }}>Organ Awareness</a>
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
        </nav>
      </header>

      <main className="login-main" id="features">
        <section style={{ minWidth: 0 }}>
          <div className="login-hero-eyebrow">
            <StatusBadge tone="mint" label={t("loginBadge")} />
          </div>

          <h1 className="login-headline">
            {t("loginHeadline1")}
            <br />
            <span className="login-headline-accent">{t("loginHeadline2")}</span>
          </h1>

          <p className="login-subtitle" style={{ maxWidth: "48ch" }}>
            {t("loginSubtitle")}
          </p>

          <div className="auth-action-card">
            {authMode === "reset" ? (
              <div>
                <h2 style={{ fontSize: "1.12rem", marginBottom: "0.25rem" }}>
                  {t("resetTitle")}
                </h2>
                <p style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)" }}>
                  {t("resetSub")}
                </p>
              </div>
            ) : (
              <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === "signin"}
                  className={`auth-mode-tab ${authMode === "signin" ? "auth-mode-tab--active" : ""}`}
                  onClick={() => {
                    setAuthMode("signin");
                    setLocalError(null);
                    setResetSent(false);
                    clearError();
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === "signup"}
                  className={`auth-mode-tab ${authMode === "signup" ? "auth-mode-tab--active" : ""}`}
                  onClick={() => {
                    setAuthMode("signup");
                    setLocalError(null);
                    setResetSent(false);
                    clearError();
                  }}
                >
                  Create Account
                </button>
              </div>
            )}

            {!firebaseEnv.configured && (
              <ErrorBanner
                variant="warning"
                message={`Sign-in is not configured yet (${firebaseEnv.missingKeys.join(", ")}).`}
              />
            )}

            {resetSent && (
              <ErrorBanner variant="info" message={t("resetSentMsg")} />
            )}

            {activeError && (
              <ErrorBanner
                variant="error"
                message={activeError}
                onDismiss={() => {
                  setLocalError(null);
                  clearError();
                }}
              />
            )}

            <form onSubmit={handleEmailSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }} noValidate>
              {authMode === "signup" && (
                <div className="field-group">
                  <label htmlFor="auth-name" className="field-label">Full Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    className="field-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    autoComplete="name"
                    required
                  />
                </div>
              )}

              <div className="field-group">
                <label htmlFor="auth-email" className="field-label">Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              {authMode !== "reset" && (
                <div className="field-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                    <label htmlFor="auth-password" className="field-label">Password</label>
                    {authMode === "signin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode("reset");
                          setLocalError(null);
                          setResetSent(false);
                          clearError();
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          color: "var(--color-mint)",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {t("forgotPassword")}
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    className="field-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === "signup" ? "Minimum 6 characters" : "Enter your password"}
                    autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                className="btn-primary"
                disabled={!firebaseEnv.configured || submitting}
              >
                {submitting
                  ? "Please wait..."
                  : authMode === "reset"
                    ? t("sendResetBtn")
                    : authMode === "signup"
                      ? "Create Account"
                      : "Sign In"}
              </button>

              {authMode === "reset" && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setAuthMode("signin");
                    setLocalError(null);
                    setResetSent(false);
                    clearError();
                  }}
                >
                  {t("backToSignIn")}
                </button>
              )}
            </form>

            {authMode !== "reset" && (
              <>
                <div className="auth-divider">
                  <span>or</span>
                </div>

                <GoogleSignInButton
                  onClick={handleGoogleLogin}
                  loading={submitting}
                  disabled={!firebaseEnv.configured}
                  label={authMode === "signup" ? "Sign up with Google" : t("continueWithGoogle")}
                />
              </>
            )}

            {status === "error" && firebaseUser && (
              <div style={{ display: "flex", gap: "0.6rem" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => void refreshSession()}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Try Again
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => void signOut()}
                >
                  Sign Out
                </button>
              </div>
            )}

            <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", textAlign: "center" }}>
              {t("loginProtectedNote")}
            </p>
          </div>

          <div className="pillar-grid" aria-label="Key Platform Features">
            <div className="pillar-item">
              <span className="pillar-icon" aria-hidden="true">
                <Droplets size={17} />
              </span>
              <span className="pillar-title">FEFO Inventory</span>
              <span className="pillar-caption">Track &amp; prevent expiry</span>
            </div>
            <div className="pillar-item">
              <span className="pillar-icon" aria-hidden="true">
                <MapPin size={17} />
              </span>
              <span className="pillar-title">Live Discovery</span>
              <span className="pillar-caption">Nearby verified banks</span>
            </div>
            <div className="pillar-item">
              <span className="pillar-icon" aria-hidden="true">
                <Bot size={17} />
              </span>
              <span className="pillar-title">AI Assistant</span>
              <span className="pillar-caption">EN · தமிழ் · हिन्दी</span>
            </div>
          </div>
        </section>

        <aside className="preview-frame anim-rise" aria-label="HEMO LINK AI Platform Preview">
          <div className="preview-header">
            <div>
              <p className="preview-tile-title">HEMO LINK AI Command Center</p>
              <h2 style={{ fontSize: "1.15rem", marginTop: "0.15rem" }}>
                Intelligent Blood Network Overview
              </h2>
            </div>
            <StatusBadge tone="mint" label="Ready" />
          </div>

          <div className="preview-bento">
            <div className="preview-tile">
              <span className="preview-tile-title">
                <Activity size={12} style={{ verticalAlign: "-1px", marginRight: 5 }} aria-hidden="true" />
                Emergency Coordination
              </span>
              <strong style={{ fontSize: "0.95rem" }}>8-Stage Request Tracking</strong>
              <p style={{ fontSize: "0.76rem", color: "var(--color-text-secondary)" }}>
                Connect hospitals, blood banks, and consenting donors with freshness timestamps.
              </p>
            </div>

            <div className="preview-tile">
              <span className="preview-tile-title">
                <Clock size={12} style={{ verticalAlign: "-1px", marginRight: 5, color: "var(--color-amber)" }} aria-hidden="true" />
                Wastage Prevention
              </span>
              <strong style={{ fontSize: "0.95rem" }}>FEFO &amp; Expiry Alerts</strong>
              <p style={{ fontSize: "0.76rem", color: "var(--color-text-secondary)" }}>
                Prioritizes earliest-expiring units with automated critical alerts for blood banks.
              </p>
            </div>

            <div className="preview-tile">
              <span className="preview-tile-title">
                <HeartHandshake size={12} style={{ verticalAlign: "-1px", marginRight: 5, color: "var(--color-mint)" }} aria-hidden="true" />
                Donor Privacy
              </span>
              <strong style={{ fontSize: "0.95rem" }}>Consent-Based GPS</strong>
              <p style={{ fontSize: "0.76rem", color: "var(--color-text-secondary)" }}>
                Live location shares only after donor approval and ends automatically when closed.
              </p>
            </div>

            <div className="preview-tile">
              <span className="preview-tile-title">
                <ShieldCheck size={12} style={{ verticalAlign: "-1px", marginRight: 5, color: "var(--color-teal-bright)" }} aria-hidden="true" />
                Multilingual AI
              </span>
              <strong style={{ fontSize: "0.95rem" }}>Voice &amp; Text Assistant</strong>
              <p style={{ fontSize: "0.76rem", color: "var(--color-text-secondary)" }}>
                Answers questions, guides workflows, and checks stock in English, Tamil &amp; Hindi.
              </p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
