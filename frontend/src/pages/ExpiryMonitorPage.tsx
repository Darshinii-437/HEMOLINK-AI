import { useCallback, useEffect, useState } from "react";
import { Clock, Download, RefreshCw } from "lucide-react";
import { downloadCsv } from "../utils/csvExport";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { getComponentRules, getExpiryReport, runExpirySweep } from "../services/platformApi";
import type { BloodComponentRule, ExpiryReport } from "../types/domain";
import { mapAuthError } from "../utils/authErrors";

export function ExpiryMonitorPage() {
  const { profile, getToken } = useAuth();
  const { t } = useI18n();
  const canSweep = profile?.verifiedRole === "blood_bank" || profile?.verifiedRole === "admin";

  const [report, setReport] = useState<ExpiryReport | null>(null);
  const [rules, setRules] = useState<BloodComponentRule[]>([]);
  const [feedback, setFeedback] = useState<{ type: "info" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [rep, r] = await Promise.all([
        getExpiryReport(getToken),
        getComponentRules(getToken),
      ]);
      setReport(rep);
      setRules(r);
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  }, [getToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSweep = async () => {
    setFeedback(null);
    try {
      const res = await runExpirySweep(getToken);
      setFeedback({
        type: "info",
        text: `Expiry sweep completed: ${res.markedExpired} unit(s) transitioned to Expired, ${res.alertsSent} alert(s) dispatched.`,
      });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  const handleExportExpiryCsv = () => {
    if (!report) return;
    downloadCsv(
      `hemolink-expiry-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Unit Code", "Blood Group", "Component", "Expiry Date", "Days Until Expiry", "Risk", "Status", "Bank"],
      report.atRiskUnits.map((u) => [
        u.unitCode,
        u.bloodGroup,
        u.componentCode,
        u.expiryDate,
        u.daysUntilExpiry,
        u.expiryRisk,
        u.status,
        u.bloodBankName,
      ])
    );
  };

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navExpiry")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {t("expirySub")}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={handleExportExpiryCsv}
            disabled={!report || report.atRiskUnits.length === 0}
          >
            <Download size={14} aria-hidden="true" />
            Export Audit CSV
          </button>
          {canSweep && (
            <button type="button" className="btn-primary btn-sm" onClick={() => void handleSweep()}>
              <RefreshCw size={14} aria-hidden="true" />
              {t("runSweepBtn")}
            </button>
          )}
        </div>
      </div>

      <ErrorBanner
        variant="info"
        message="AI and automated alerts only flag stock for administrative review — licensed blood-bank personnel always make final release or discard decisions."
      />

      {feedback && (
        <ErrorBanner variant={feedback.type} message={feedback.text} onDismiss={() => setFeedback(null)} />
      )}

      <section className="dashboard-grid">
        <article className="surface-card metric-card">
          <span className="metric-card-title">Expired Units</span>
          <span className="metric-card-value" style={{ color: "var(--color-blood-red-text)" }}>
            {report?.expiredCount ?? 0}
          </span>
        </article>
        <article className="surface-card metric-card">
          <span className="metric-card-title">Critical Risk (≤48h / Rule)</span>
          <span className="metric-card-value" style={{ color: "var(--color-amber)" }}>
            {report?.criticalCount ?? 0}
          </span>
        </article>
        <article className="surface-card metric-card">
          <span className="metric-card-title">Healthy Stock</span>
          <span className="metric-card-value" style={{ color: "var(--color-mint)" }}>
            {report?.availableOkCount ?? 0}
          </span>
        </article>
      </section>

      <section className="surface-card card-padded">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Clock size={18} color="var(--color-amber)" aria-hidden="true" />
          <h2 style={{ fontSize: "1.1rem" }}>Units Requiring Stock Review</h2>
        </div>
        {!report || report.atRiskUnits.length === 0 ? (
          <div className="empty-state">
            <p>No expiring or expired units currently flagged.</p>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Unit Code</th>
                  <th>Group</th>
                  <th>Component</th>
                  <th>Expiry Date</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {report.atRiskUnits.map((u) => (
                  <tr key={u.id}>
                    <td className="mono">{u.unitCode}</td>
                    <td>{u.bloodGroup}</td>
                    <td>{u.componentCode}</td>
                    <td>{u.expiryDate} ({u.daysUntilExpiry}d)</td>
                    <td>
                      <StatusBadge
                        tone={u.expiryRisk === "warning" ? "amber" : "red"}
                        label={u.expiryRisk}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-card card-padded">
        <h2 style={{ fontSize: "1.1rem" }}>Verified Component Shelf-Life Reference Rules</h2>
        <div className="info-grid">
          {rules.map((r) => (
            <article key={r.code} className="info-card">
              <strong>{r.displayName}</strong>
              <p style={{ fontSize: "0.84rem", color: "var(--color-mint)" }}>
                {r.standardShelfLifeDays} days · {r.storageCondition}
              </p>
              <p style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>{r.referenceNote}</p>
            </article>
          ))}
        </div>
      </section>
    </AppLayout>
  );
}
