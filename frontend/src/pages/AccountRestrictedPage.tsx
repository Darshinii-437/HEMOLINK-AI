import { Ban, LogOut } from "lucide-react";
import { HemoLinkLogo } from "../components/brand/HemoLinkLogo";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";

export function AccountRestrictedPage() {
  const { profile, signOut } = useAuth();
  const isSuspended = profile?.accountStatus === "suspended";

  return (
    <div className="page-shell">
      <header className="top-nav">
        <HemoLinkLogo size={32} subtitle="Account Status" />
      </header>
      <main className="centered-main">
        <section className="surface-card status-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="pillar-icon" style={{ color: "var(--color-blood-red-text)" }}>
              <Ban size={20} />
            </span>
            <StatusBadge
              tone="red"
              label={isSuspended ? "Account Suspended" : "Account Deactivated"}
            />
          </div>
          <h1 style={{ fontSize: "1.55rem" }}>Access restricted</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.93rem" }}>
            {isSuspended
              ? "Your account has been suspended by platform administration. Protected API routes are blocked until the account is reinstated."
              : "This account has been deactivated and cannot access platform workflows."}
          </p>
          <button type="button" className="btn-secondary" onClick={() => void signOut()}>
            <LogOut size={16} aria-hidden="true" />
            Sign Out
          </button>
        </section>
      </main>
    </div>
  );
}
