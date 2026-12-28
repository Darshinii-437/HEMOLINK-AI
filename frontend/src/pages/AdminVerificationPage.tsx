import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import {
  decideOrgVerification,
  listAuditLogs,
  listPendingVerifications,
} from "../services/platformApi";
import { ROLE_LABELS, type UserProfile } from "../types/auth";
import type { AuditEvent } from "../types/domain";
import { mapAuthError } from "../utils/authErrors";

export function AdminVerificationPage() {
  const { getToken } = useAuth();
  const { t } = useI18n();
  const [pending, setPending] = useState<UserProfile[]>([]);
  const [audits, setAudits] = useState<AuditEvent[]>([]);
  const [feedback, setFeedback] = useState<{ type: "info" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([
        listPendingVerifications(getToken),
        listAuditLogs(getToken),
      ]);
      setPending(p);
      setAudits(a);
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  }, [getToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDecision = async (userId: string, approve: boolean) => {
    setFeedback(null);
    try {
      await decideOrgVerification(getToken, userId, {
        approve,
        note: approve ? "License verified by admin" : "Verification declined",
      });
      setFeedback({
        type: "info",
        text: approve ? "Organization verified and role unlocked." : "Organization verification rejected.",
      });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navAdmin")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            Independent license verification queue and immutable security audit log.
          </p>
        </div>
        <ShieldCheck size={22} color="var(--color-mint)" aria-hidden="true" />
      </div>

      {feedback && (
        <ErrorBanner variant={feedback.type} message={feedback.text} onDismiss={() => setFeedback(null)} />
      )}

      <section className="surface-card card-padded">
        <h2 style={{ fontSize: "1.1rem" }}>Pending Organization Verifications ({pending.length})</h2>
        {pending.length === 0 ? (
          <div className="empty-state">
            <p>No hospitals or blood banks are awaiting verification right now.</p>
          </div>
        ) : (
          <div className="card-stack">
            {pending.map((u) => (
              <article key={u.id} className="info-card">
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div>
                    <strong>{u.organization?.organizationName ?? u.displayName}</strong>
                    <p style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}>
                      {u.requestedRole ? ROLE_LABELS[u.requestedRole] : "Org"} · License{" "}
                      <span className="mono">{u.organization?.licenseNumber ?? "—"}</span> · {u.organization?.city ?? "—"}
                    </p>
                  </div>
                  <StatusBadge tone="amber" label="Pending Review" />
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => void handleDecision(u.id, true)}
                  >
                    Approve Facility
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => void handleDecision(u.id, false)}
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card card-padded">
        <h2 style={{ fontSize: "1.1rem" }}>Recent Security Audit Events</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Outcome</th>
                <th>Detail</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id}>
                  <td className="mono">{a.action}</td>
                  <td>
                    <StatusBadge
                      tone={a.outcome === "success" ? "mint" : "red"}
                      label={a.outcome}
                      showDot={false}
                    />
                  </td>
                  <td>{a.detail}</td>
                  <td>{new Date(a.occurredAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppLayout>
  );
}
