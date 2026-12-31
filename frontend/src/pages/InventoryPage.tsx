import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Download, Droplets } from "lucide-react";
import { downloadCsv } from "../utils/csvExport";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge, type BadgeTone } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import {
  createBloodUnit,
  getComponentRules,
  listBloodUnitsFefo,
  updateBloodUnitStatus,
} from "../services/platformApi";
import {
  BLOOD_GROUPS,
  type BloodComponentRule,
  type BloodGroup,
  type BloodUnitView,
  type DataFreshness,
  type ExpiryRisk,
  type UnitStatus,
} from "../types/domain";
import { mapAuthError } from "../utils/authErrors";

const RISK_TONE: Record<ExpiryRisk, BadgeTone> = {
  ok: "mint",
  warning: "amber",
  critical: "red",
  expired: "red",
};

export function InventoryPage() {
  const { profile, getToken } = useAuth();
  const { t } = useI18n();
  const canWrite = profile?.verifiedRole === "blood_bank" || profile?.verifiedRole === "admin";

  const [units, setUnits] = useState<BloodUnitView[]>([]);
  const [rules, setRules] = useState<BloodComponentRule[]>([]);
  const [unitCode, setUnitCode] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [componentCode, setComponentCode] = useState("prbc");
  const [collectionDate, setCollectionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [expiryDate, setExpiryDate] = useState("");
  const [filterGroup, setFilterGroup] = useState("");
  const [feedback, setFeedback] = useState<{ type: "info" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([
        listBloodUnitsFefo(getToken, filterGroup ? { bloodGroup: filterGroup } : undefined),
        getComponentRules(getToken),
      ]);
      setUnits(u);
      setRules(r);
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  }, [getToken, filterGroup]);

  useEffect(() => {
    void load();
  }, [load]);

  const freshnessLabel = (f: DataFreshness) =>
    f === "live"
      ? t("freshnessLive")
      : f === "recently_updated"
        ? t("freshnessRecent")
        : t("freshnessStale");

  const handleAddUnit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await createBloodUnit(getToken, {
        unitCode: unitCode.trim(),
        bloodGroup,
        componentCode,
        collectionDate,
        expiryDate: expiryDate || undefined,
      });
      setUnitCode("");
      setExpiryDate("");
      setFeedback({ type: "info", text: "Blood unit registered and sorted via FEFO." });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  const handleTransition = async (unitId: string, status: UnitStatus) => {
    setFeedback(null);
    try {
      await updateBloodUnitStatus(getToken, unitId, {
        status,
        reason: `Updated from inventory dashboard (${status})`,
      });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `hemolink-inventory-fefo-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Unit Code", "Blood Group", "Component", "Collection Date", "Expiry Date", "Days Left", "Expiry Risk", "Status", "Freshness", "Updated At"],
      units.map((u) => [
        u.unitCode,
        u.bloodGroup,
        u.componentCode,
        u.collectionDate,
        u.expiryDate,
        u.daysUntilExpiry,
        u.expiryRisk,
        u.status,
        u.freshness,
        u.updatedAt,
      ])
    );
  };

  const selectedRule = rules.find((r) => r.code === componentCode);

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navInventory")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {t("inventorySub")}
          </p>
        </div>
        <StatusBadge tone="mint" label="FEFO Active" />
      </div>

      {feedback && (
        <ErrorBanner
          variant={feedback.type}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {canWrite && (
        <form className="surface-card card-padded" onSubmit={handleAddUnit}>
          <h2 style={{ fontSize: "1.1rem" }}>{t("addUnitHeading")}</h2>
          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="unit-code" className="field-label">Unique Unit / Bag Code *</label>
              <input
                id="unit-code"
                className="field-input mono"
                value={unitCode}
                onChange={(e) => setUnitCode(e.target.value)}
                placeholder="e.g., TN-BB-2026-0001"
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="unit-bg" className="field-label">Blood Group *</label>
              <select
                id="unit-bg"
                className="field-select"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
              >
                {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="unit-comp" className="field-label">Component *</label>
              <select
                id="unit-comp"
                className="field-select"
                value={componentCode}
                onChange={(e) => setComponentCode(e.target.value)}
              >
                {rules.map((r) => (
                  <option key={r.code} value={r.code}>{r.displayName}</option>
                ))}
              </select>
              {selectedRule && (
                <span className="field-hint">
                  Standard shelf life: {selectedRule.standardShelfLifeDays} days · {selectedRule.storageCondition}
                </span>
              )}
            </div>
            <div className="field-group">
              <label htmlFor="unit-coll" className="field-label">Collection Date *</label>
              <input
                id="unit-coll"
                type="date"
                className="field-input"
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="unit-exp" className="field-label">Expiry Date (optional override)</label>
              <input
                id="unit-exp"
                type="date"
                className="field-input"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
              <span className="field-hint">
                Leave blank to apply standard reference shelf life; verify physical bag label.
              </span>
            </div>
          </div>
          <div>
            <button type="submit" className="btn-primary">{t("addUnitBtn")}</button>
          </div>
        </form>
      )}

      <section className="surface-card card-padded">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Droplets size={18} color="var(--color-mint)" aria-hidden="true" />
            <h2 style={{ fontSize: "1.1rem" }}>FEFO-Ordered Stock ({units.length})</h2>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <select
              aria-label="Filter blood group"
              className="lang-select"
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
            >
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
            </select>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={handleExportCsv}
              disabled={units.length === 0}
            >
              <Download size={14} aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {units.length === 0 ? (
          <div className="empty-state">
            <p>No verified blood units are recorded yet. Inventory is never fabricated.</p>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Unit Code</th>
                  <th>Group</th>
                  <th>Component</th>
                  <th>Expiry (FEFO)</th>
                  <th>Status</th>
                  <th>Freshness</th>
                  {canWrite && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {units.map((u) => (
                  <tr key={u.id}>
                    <td className="mono">{u.unitCode}</td>
                    <td><strong>{u.bloodGroup}</strong></td>
                    <td>{u.componentCode}</td>
                    <td>
                      {u.expiryDate}{" "}
                      <StatusBadge
                        tone={RISK_TONE[u.expiryRisk]}
                        label={`${u.daysUntilExpiry}d`}
                        showDot={false}
                      />
                    </td>
                    <td>
                      <StatusBadge tone="neutral" label={u.status} showDot={false} />
                    </td>
                    <td>
                      <StatusBadge
                        tone={u.freshness === "live" ? "mint" : u.freshness === "recently_updated" ? "teal" : "amber"}
                        label={freshnessLabel(u.freshness)}
                      />
                    </td>
                    {canWrite && (
                      <td>
                        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                          {u.status === "available" && (
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => void handleTransition(u.id, "reserved")}
                            >
                              Reserve
                            </button>
                          )}
                          {(u.status === "available" || u.status === "reserved") && (
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => void handleTransition(u.id, "issued")}
                            >
                              Issue
                            </button>
                          )}
                          {u.status !== "discarded" && u.status !== "issued" && (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => void handleTransition(u.id, "discarded")}
                            >
                              Discard
                            </button>
                          )}
                        </div>
                      </td>
                    )}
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
