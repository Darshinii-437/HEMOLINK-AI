import { Link } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { HemoLinkLogo } from "../components/brand/HemoLinkLogo";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";

export function UnauthorizedPage() {
  const { profile } = useAuth();
  const safePath = profile?.verifiedRole
    ? `/dashboard/${profile.verifiedRole}`
    : "/onboarding";

  return (
    <div className="page-shell">
      <header className="top-nav">
        <HemoLinkLogo size={32} subtitle="Access Control" />
      </header>
      <main className="centered-main">
        <section className="surface-card status-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="pillar-icon" style={{ color: "var(--color-blood-red-text)" }}>
              <ShieldX size={20} />
            </span>
            <StatusBadge tone="red" label="403 · Forbidden" />
          </div>
          <h1 style={{ fontSize: "1.55rem" }}>Permission required</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.93rem" }}>
            Your account role does not have access to this page.
          </p>
          <div>
            <Link className="btn-primary" to={safePath}>
              Return to My Dashboard
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
