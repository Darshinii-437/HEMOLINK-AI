import { Clock, LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { HemoLinkLogo } from "../components/brand/HemoLinkLogo";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { ROLE_LABELS } from "../types/auth";

export function VerificationPendingPage() {
  const { profile, refreshSession, signOut } = useAuth();
  const isRejected = profile?.accountStatus === "verification_rejected";

  return (
    <div className="page-shell">
      <header className="top-nav">
        <HemoLinkLogo size={32} subtitle="Organization Verification" />
        <button type="button" className="btn-secondary" onClick={() => void signOut()}>
          <LogOut size={15} aria-hidden="true" />
          Sign Out
        </button>
      </header>

      <main className="centered-main">
        <section className="surface-card status-panel">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
            <span className="pillar-icon" style={{ width: 42, height: 42, color: isRejected ? "var(--color-blood-red-text)" : "var(--color-amber)" }}>
              {isRejected ? <ShieldAlert size={22} /> : <Clock size={22} />}
            </span>
            <StatusBadge
              tone={isRejected ? "red" : "amber"}
              label={isRejected ? "Verification Rejected" : "Pending Admin Review"}
            />
          </div>

          <div>
            <h1 style={{ fontSize: "1.6rem" }}>
              {isRejected
                ? "Organization verification was not approved"
                : "Your organization is awaiting verification"}
            </h1>
            <p style={{ color: "var(--color-text-secondary)", marginTop: "0.5rem", fontSize: "0.93rem" }}>
              {isRejected
                ? "Your submitted facility details could not be verified. Contact the platform administrator for clarification before re-submitting."
                : "Hospital and blood bank privileges are strictly separated from Google Sign-In. Access to facility dashboards and inventory tools unlocks only after independent verification."}
            </p>
          </div>

          <div className="kv-grid">
            <div>
              <p className="kv-label">Requested Role</p>
              <p className="kv-value">
                {profile?.requestedRole ? ROLE_LABELS[profile.requestedRole] : "—"}
              </p>
            </div>
            <div>
              <p className="kv-label">Verified Role</p>
              <p className="kv-value" style={{ color: "var(--color-amber)" }}>
                Not yet granted
              </p>
            </div>
            <div>
              <p className="kv-label">Organization</p>
              <p className="kv-value">{profile?.organization?.organizationName ?? "—"}</p>
            </div>
            <div>
              <p className="kv-label">License / Registration</p>
              <p className="kv-value mono">{profile?.organization?.licenseNumber ?? "—"}</p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button type="button" className="btn-primary" onClick={() => void refreshSession()}>
              <RefreshCw size={16} aria-hidden="true" />
              Check Verification Status
            </button>
            <button type="button" className="btn-secondary" onClick={() => void signOut()}>
              <LogOut size={16} aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
