import { useEffect, useState, type FormEvent } from "react";
import { HeartHandshake, ShieldAlert } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import {
  getMyDonorHistory,
  getMyDonorProfile,
  saveMyDonorProfile,
} from "../services/platformApi";
import {
  BLOOD_GROUPS,
  type AvailabilityStatus,
  type BloodGroup,
  type DonorResponseRecord,
} from "../types/domain";
import { mapAuthError } from "../utils/authErrors";

export function DonorPortalPage() {
  const { getToken } = useAuth();
  const { t } = useI18n();

  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [availabilityStatus, setAvailabilityStatus] =
    useState<AvailabilityStatus>("temporarily_unavailable");
  const [consentContact, setConsentContact] = useState(false);
  const [consentEmergencyAlerts, setConsentEmergencyAlerts] = useState(false);
  const [consentLocationSharing, setConsentLocationSharing] = useState(false);
  const [lastDonatedDate, setLastDonatedDate] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [history, setHistory] = useState<DonorResponseRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "info" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getMyDonorProfile(getToken), getMyDonorHistory(getToken)])
      .then(([profile, hist]) => {
        if (!active) return;
        if (profile) {
          setBloodGroup(profile.bloodGroup);
          setCity(profile.city);
          setArea(profile.area ?? "");
          setAvailabilityStatus(profile.availabilityStatus);
          setConsentContact(profile.consentContact);
          setConsentEmergencyAlerts(profile.consentEmergencyAlerts);
          setConsentLocationSharing(profile.consentLocationSharing);
          setLastDonatedDate(profile.lastDonatedDate ?? "");
          setUpdatedAt(profile.updatedAt);
        }
        setHistory(hist);
      })
      .catch((err) => {
        if (active) setMessage({ type: "error", text: mapAuthError(err).message });
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const saved = await saveMyDonorProfile(getToken, {
        bloodGroup,
        city: city.trim(),
        area: area.trim() || undefined,
        availabilityStatus,
        consentContact,
        consentEmergencyAlerts,
        consentLocationSharing,
        lastDonatedDate: lastDonatedDate || undefined,
      });
      setUpdatedAt(saved.updatedAt);
      setMessage({ type: "info", text: "Donor profile and consent preferences saved." });
    } catch (err) {
      setMessage({ type: "error", text: mapAuthError(err).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navDonor")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {t("donorPortalSub")}
          </p>
        </div>
        <StatusBadge
          tone={availabilityStatus === "available" ? "mint" : "neutral"}
          label={availabilityStatus.replace(/_/g, " ")}
        />
      </div>

      <ErrorBanner variant="warning" message={t("availabilityDisclaimer")} />

      {message && (
        <ErrorBanner
          variant={message.type}
          message={message.text}
          onDismiss={() => setMessage(null)}
        />
      )}

      <form className="surface-card card-padded" onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="field-group">
            <label htmlFor="donor-bg" className="field-label">{t("bloodGroup")} *</label>
            <select
              id="donor-bg"
              className="field-select"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="donor-avail" className="field-label">{t("availabilityLabel")}</label>
            <select
              id="donor-avail"
              className="field-select"
              value={availabilityStatus}
              onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
            >
              <option value="available">Available</option>
              <option value="temporarily_unavailable">Temporarily Unavailable</option>
              <option value="do_not_disturb">Do Not Disturb</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="donor-city" className="field-label">{t("city")} *</label>
            <input
              id="donor-city"
              className="field-input"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Chennai"
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="donor-area" className="field-label">General Area (Private)</label>
            <input
              id="donor-area"
              className="field-input"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Optional neighborhood"
            />
          </div>

          <div className="field-group">
            <label htmlFor="donor-last" className="field-label">Last Donated Date (Optional)</label>
            <input
              id="donor-last"
              type="date"
              className="field-input"
              value={lastDonatedDate}
              onChange={(e) => setLastDonatedDate(e.target.value)}
            />
          </div>
        </div>

        <div className="card-stack">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ShieldAlert size={16} color="var(--color-mint)" aria-hidden="true" />
            <strong style={{ fontSize: "0.9rem" }}>Explicit Privacy & Consent Controls</strong>
          </div>

          <label className="consent-row">
            <input
              type="checkbox"
              checked={consentEmergencyAlerts}
              onChange={(e) => setConsentEmergencyAlerts(e.target.checked)}
            />
            <span>
              <strong>Emergency Request Alerts</strong>
              <br />
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                Allow authorized requesters to send notifications matching my blood group and city.
              </span>
            </span>
          </label>

          <label className="consent-row">
            <input
              type="checkbox"
              checked={consentContact}
              onChange={(e) => setConsentContact(e.target.checked)}
            />
            <span>
              <strong>Consent to Coordinate Contact</strong>
              <br />
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                Private contact details remain hidden publicly and are shared only after voluntary acceptance.
              </span>
            </span>
          </label>

          <label className="consent-row">
            <input
              type="checkbox"
              checked={consentLocationSharing}
              onChange={(e) => setConsentLocationSharing(e.target.checked)}
            />
            <span>
              <strong>Allow Temporary Location Sharing Prompt</strong>
              <br />
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                Location is never shared automatically — only if you opt in per accepted request, and stops when the request closes or you revoke it.
              </span>
            </span>
          </label>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
            {updatedAt ? `Last updated: ${new Date(updatedAt).toLocaleString()}` : "Not saved yet"}
          </span>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "..." : t("saveDonorBtn")}
          </button>
        </div>
      </form>

      <section className="surface-card card-padded">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <HeartHandshake size={18} color="var(--color-mint)" aria-hidden="true" />
          <h2 style={{ fontSize: "1.1rem" }}>{t("historyTitle")}</h2>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">
            <p>No emergency request responses recorded yet.</p>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Decision</th>
                  <th>Location Shared</th>
                  <th>Responded</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="mono">{h.requestId.slice(0, 8)}…</td>
                    <td>
                      <StatusBadge
                        tone={h.decision === "accepted" ? "mint" : "neutral"}
                        label={h.decision}
                      />
                    </td>
                    <td>{h.locationSharingGranted ? "Yes (Temporary)" : "No"}</td>
                    <td>{new Date(h.respondedAt).toLocaleString()}</td>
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
