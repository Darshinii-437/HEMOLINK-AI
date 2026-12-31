import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Activity, AlertTriangle, Clock, Crosshair, ExternalLink, MapPinOff, PhoneCall, QrCode, RefreshCw, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { EmergencyHelplineStrip } from "../components/common/EmergencyHelplineStrip";
import { EmergencyQrCardModal } from "../components/common/EmergencyQrCardModal";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge, type BadgeTone } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import {
  createBloodRequest,
  getMyDonorHistory,
  getMyDonorProfile,
  listBloodRequests,
  listRequestLocations,
  respondToBloodRequest,
  revokeLocationPermission,
  updateBloodRequestStatus,
} from "../services/platformApi";
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type BloodRequest,
  type DonorProfile,
  type LocationPermission,
  type RequestStatus,
  type RequestUrgency,
} from "../types/domain";
import { mapAuthError } from "../utils/authErrors";
import { evaluateRequestSla } from "../utils/requestSla";

const STATUS_TONE: Record<RequestStatus, BadgeTone> = {
  created: "neutral",
  searching: "teal",
  notification_sent: "amber",
  response_received: "mint",
  confirmed: "mint",
  fulfilled: "mint",
  cancelled: "neutral",
  expired: "red",
};

export function EmergencyRequestsPage() {
  const { profile, getToken } = useAuth();
  const { t } = useI18n();
  const role = profile?.verifiedRole ?? "patient";
  const canCreate = role === "patient" || role === "hospital" || role === "blood_bank" || role === "admin";

  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donorProfile, setDonorProfile] = useState<DonorProfile | null | undefined>(undefined);
  const [acceptedReqIds, setAcceptedReqIds] = useState<Set<string>>(new Set());
  const [locationsByReq, setLocationsByReq] = useState<Record<string, LocationPermission[]>>({});
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [componentCode, setComponentCode] = useState("prbc");
  const [unitsNeeded, setUnitsNeeded] = useState(1);
  const [urgency, setUrgency] = useState<RequestUrgency>("critical");
  const [hospitalName, setHospitalName] = useState("");
  const [city, setCity] = useState("");
  const [locationDetails, setLocationDetails] = useState("");
  const [grantLoc, setGrantLoc] = useState(false);
  const [approxArea, setApproxArea] = useState("");
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [capturingGps, setCapturingGps] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "info" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [qrRequest, setQrRequest] = useState<BloodRequest | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      const [list, dp, hist] = await Promise.all([
        listBloodRequests(getToken),
        role === "donor" ? getMyDonorProfile(getToken).catch(() => null) : Promise.resolve(null),
        role === "donor" ? getMyDonorHistory(getToken).catch(() => []) : Promise.resolve([]),
      ]);
      setRequests(list);
      setDonorProfile(dp);
      setAcceptedReqIds(new Set(hist.filter((h) => h.decision === "accepted").map((h) => h.requestId)));
      const locMap: Record<string, LocationPermission[]> = {};
      await Promise.all(
        list.map(async (r) => {
          try {
            locMap[r.id] = await listRequestLocations(getToken, r.id);
          } catch {
            locMap[r.id] = [];
          }
        })
      );
      setLocationsByReq(locMap);
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  }, [getToken, role]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 15000);
    const clock = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(clock);
    };
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      await createBloodRequest(getToken, {
        bloodGroup,
        componentCode,
        unitsNeeded: Number(unitsNeeded),
        urgency,
        hospitalName: hospitalName.trim(),
        city: city.trim(),
        locationDetails: locationDetails.trim() || undefined,
      });
      setHospitalName("");
      setCity("");
      setLocationDetails("");
      setFeedback({
        type: "info",
        text: "Blood request created. Matched consented donors (if any) were notified with live freshness checks.",
      });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    } finally {
      setLoading(false);
    }
  };

  const captureLiveGps = () => {
    if (!("geolocation" in navigator)) {
      setFeedback({ type: "error", text: "Live GPS is not supported in this browser." });
      return;
    }
    setCapturingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setCapturingGps(false);
        setFeedback({
          type: "info",
          text: `Live GPS captured (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}). It will only be sent if you click Voluntarily Accept.`,
        });
      },
      () => {
        setCapturingGps(false);
        setFeedback({ type: "error", text: "Location permission denied or unavailable." });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleRespond = async (requestId: string, decision: "accepted" | "declined") => {
    setFeedback(null);
    try {
      await respondToBloodRequest(getToken, requestId, {
        decision,
        grantLocationSharing: decision === "accepted" && grantLoc,
        approxArea: approxArea.trim() || undefined,
        latitude: decision === "accepted" && grantLoc ? gpsCoords?.lat : undefined,
        longitude: decision === "accepted" && grantLoc ? gpsCoords?.lon : undefined,
      });
      setFeedback({
        type: "info",
        text:
          decision === "accepted"
            ? "Accepted! Patient/hospital location and directions are now shown on this card and saved in Notifications."
            : "Voluntary response recorded (declined).",
      });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  const handleFulfill = async (requestId: string) => {
    const note = window.prompt(
      "Enter verification/confirmation note before marking this request as Fulfilled:"
    );
    if (!note || !note.trim()) return;
    try {
      await updateBloodRequestStatus(getToken, requestId, {
        status: "fulfilled",
        confirmationNote: note.trim(),
      });
      setFeedback({
        type: "info",
        text: "Request confirmed fulfilled. Any temporary donor location sharing was automatically stopped.",
      });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  const handleCancel = async (requestId: string) => {
    try {
      await updateBloodRequestStatus(getToken, requestId, { status: "cancelled" });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  const handleRevokeLocation = async (permId: string) => {
    try {
      await revokeLocationPermission(getToken, permId);
      setFeedback({ type: "info", text: "Temporary location sharing revoked immediately." });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    }
  };

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navRequests")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {t("requestsSub")}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <button type="button" className="btn-secondary btn-sm" onClick={() => void load()}>
            <RefreshCw size={14} aria-hidden="true" />
            {t("refresh")}
          </button>
          <StatusBadge tone="red" label="Emergency Workflow" />
        </div>
      </div>

      {role === "donor" && donorProfile === null && (
        <div className="banner banner--info" style={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <span>Set your blood group &amp; alert consents in the Donor Portal so matching emergency requests notify you automatically.</span>
          <Link to="/donor" className="btn-primary btn-sm">Setup Donor Profile</Link>
        </div>
      )}

      {feedback && (
        <ErrorBanner
          variant={feedback.type}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <ErrorBanner
        variant="info"
        message="Need blood urgently and no stock is matched yet? Use 'Share on WhatsApp' on any open request card to forward details directly to friends, family, or known donors."
      />

      {canCreate && (
        <form className="surface-card card-padded" onSubmit={handleCreate}>
          <h2 style={{ fontSize: "1.1rem" }}>{t("createReqHeading")}</h2>
          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="req-bg" className="field-label">{t("bloodGroup")} *</label>
              <select
                id="req-bg"
                className="field-select"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
              >
                {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="req-comp" className="field-label">{t("componentLabel")} *</label>
              <select
                id="req-comp"
                className="field-select"
                value={componentCode}
                onChange={(e) => setComponentCode(e.target.value)}
              >
                <option value="whole_blood">Whole Blood</option>
                <option value="prbc">Packed RBC (PRBC)</option>
                <option value="platelets">Platelet Concentrate</option>
                <option value="ffp">Fresh Frozen Plasma (FFP)</option>
                <option value="cryoprecipitate">Cryoprecipitate</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="req-units" className="field-label">{t("unitsNeeded")} *</label>
              <input
                id="req-units"
                type="number"
                min={1}
                max={20}
                className="field-input"
                value={unitsNeeded}
                onChange={(e) => setUnitsNeeded(Number(e.target.value))}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="req-urgency" className="field-label">{t("urgencyLabel")}</label>
              <select
                id="req-urgency"
                className="field-select"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
              >
                <option value="critical">Critical</option>
                <option value="urgent">Urgent</option>
                <option value="planned">Planned</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="req-hosp" className="field-label">{t("hospitalName")} *</label>
              <input
                id="req-hosp"
                className="field-input"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="req-city" className="field-label">{t("city")} *</label>
              <input
                id="req-city"
                className="field-input"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="field-group">
            <label htmlFor="req-loc" className="field-label">Location / Ward Details (Optional)</label>
            <input
              id="req-loc"
              className="field-input"
              value={locationDetails}
              onChange={(e) => setLocationDetails(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "..." : t("submitRequestBtn")}
            </button>
          </div>
        </form>
      )}

      {role === "donor" && (
        <section className="surface-card card-padded">
          <h2 style={{ fontSize: "1rem" }}>Consent Option for Request Responses</h2>
          <label className="consent-row">
            <input
              type="checkbox"
              checked={grantLoc}
              onChange={(e) => setGrantLoc(e.target.checked)}
            />
            <span>
              Share temporary approximate location ONLY when I click Accept (stops automatically when request ends or I revoke it).
            </span>
          </label>
          {grantLoc && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "flex-end" }}>
              <div className="field-group" style={{ maxWidth: 280 }}>
                <label htmlFor="donor-approx" className="field-label">Approximate Area (Optional)</label>
                <input
                  id="donor-approx"
                  className="field-input"
                  value={approxArea}
                  onChange={(e) => setApproxArea(e.target.value)}
                  placeholder="e.g., Adyar"
                />
              </div>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={captureLiveGps}
                disabled={capturingGps}
              >
                <Crosshair size={14} aria-hidden="true" />
                {capturingGps
                  ? "Getting GPS..."
                  : gpsCoords
                    ? `GPS Ready (${gpsCoords.lat.toFixed(3)}, ${gpsCoords.lon.toFixed(3)})`
                    : "Capture Live GPS"}
              </button>
            </div>
          )}
        </section>
      )}

      <section className="surface-card card-padded">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Activity size={18} color="var(--color-mint)" aria-hidden="true" />
          <h2 style={{ fontSize: "1.1rem" }}>{t("activeRequestsTitle")}</h2>
        </div>

        {requests.length === 0 ? (
          <div className="empty-state">
            <p>No blood requests recorded yet. Requests never fabricate donor or stock matches.</p>
          </div>
        ) : (
          <div className="card-stack">
            {requests.map((r) => {
              const activeLocs = locationsByReq[r.id] ?? [];
              const isOpen =
                r.status !== "fulfilled" && r.status !== "cancelled" && r.status !== "expired";
              const sla = evaluateRequestSla(r, nowMs);
              return (
                <article key={r.id} className="info-card">
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                    <strong>
                      {r.unitsNeeded}× {r.bloodGroup} ({r.componentCode}) — {r.hospitalName}, {r.city}
                    </strong>
                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      {isOpen && sla.level !== "none" && (
                        <StatusBadge
                          tone={sla.level === "escalate" ? "red" : sla.level === "warning" ? "amber" : "neutral"}
                          label={`Waiting ${sla.elapsedLabel}`}
                          showDot={sla.level !== "normal"}
                        />
                      )}
                      {role === "donor" && donorProfile && r.bloodGroup === donorProfile.bloodGroup && (
                        <StatusBadge tone="mint" label="Matches Your Group" showDot={false} />
                      )}
                      <StatusBadge
                        tone={r.urgency === "critical" ? "red" : "amber"}
                        label={r.urgency}
                        showDot={false}
                      />
                      <StatusBadge tone={STATUS_TONE[r.status]} label={r.status.replace(/_/g, " ")} />
                    </div>
                  </div>
                  <p style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}>
                    Freshness check: {r.dataFreshnessNote}
                  </p>

                  {isOpen && (sla.level === "warning" || sla.level === "escalate") && (
                    <div
                      role="alert"
                      style={{
                        padding: "0.7rem 0.85rem",
                        borderRadius: "var(--radius-sm)",
                        background:
                          sla.level === "escalate"
                            ? "rgba(184, 50, 69, 0.16)"
                            : "rgba(233, 173, 73, 0.14)",
                        border: `1px solid ${
                          sla.level === "escalate"
                            ? "rgba(184, 50, 69, 0.55)"
                            : "rgba(233, 173, 73, 0.5)"
                        }`,
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.45rem",
                      }}
                    >
                      <strong
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          fontSize: "0.84rem",
                          color: sla.level === "escalate" ? "var(--color-blood-red-text)" : "var(--color-amber)",
                        }}
                      >
                        {sla.level === "escalate" ? (
                          <AlertTriangle size={15} aria-hidden="true" />
                        ) : (
                          <Clock size={15} aria-hidden="true" />
                        )}
                        {sla.level === "escalate"
                          ? `Escalation Recommended — ${sla.elapsedLabel} without donor response`
                          : `SLA Warning — ${sla.elapsedLabel} elapsed awaiting response`}
                      </strong>
                      <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => setQrRequest(r)}
                        >
                          <QrCode size={13} aria-hidden="true" />
                          Share QR Poster
                        </button>
                        <Link to="/facilities" className="btn-secondary btn-sm">
                          Call Nearby Blood Bank
                        </Link>
                        <a href="tel:108" className="btn-danger btn-sm">
                          <PhoneCall size={13} aria-hidden="true" />
                          Call 108
                        </a>
                      </div>
                    </div>
                  )}

                  {activeLocs.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
                      {activeLocs.map((perm) => (
                        <div key={perm.id} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                          <StatusBadge
                            tone="teal"
                            label={
                              perm.latitude && perm.longitude
                                ? `Live GPS: ${perm.latitude.toFixed(4)}, ${perm.longitude.toFixed(4)}`
                                : `Shared area: ${perm.approxArea || "Granted"}`
                            }
                          />
                          {perm.latitude && perm.longitude && (
                            <a
                              href={`https://www.google.com/maps?q=${perm.latitude},${perm.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-secondary btn-sm"
                            >
                              <ExternalLink size={13} aria-hidden="true" />
                              Map
                            </a>
                          )}
                          {(perm.donorUserId === profile?.id || role === "admin") && (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => void handleRevokeLocation(perm.id)}
                            >
                              <MapPinOff size={13} aria-hidden="true" />
                              Revoke
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {role === "donor" && acceptedReqIds.has(r.id) && (
                    <div
                      style={{
                        padding: "0.75rem 0.9rem",
                        borderRadius: "var(--radius-sm)",
                        background: "rgba(7, 59, 50, 0.48)",
                        border: "1px solid rgba(66, 214, 176, 0.35)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.4rem",
                      }}
                    >
                      <strong style={{ color: "var(--color-mint)", fontSize: "0.86rem" }}>
                        Accepted — Coordination &amp; Hospital Details
                      </strong>
                      <p style={{ fontSize: "0.82rem" }}>
                        Hospital: <strong>{r.hospitalName}</strong>, {r.city}
                        {r.locationDetails ? ` · Ward/Location: ${r.locationDetails}` : ""}
                      </p>
                      {r.notes && (
                        <p style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                          Notes: {r.notes}
                        </p>
                      )}
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                            `${r.hospitalName} ${r.locationDetails ?? ""} ${r.city}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-primary btn-sm"
                        >
                          <ExternalLink size={13} aria-hidden="true" />
                          Navigate to Hospital
                        </a>
                        <Link to="/notifications" className="btn-secondary btn-sm">
                          View Notification
                        </Link>
                      </div>
                    </div>
                  )}

                  {isOpen && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.25rem" }}>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => setQrRequest(r)}
                      >
                        <QrCode size={13} aria-hidden="true" />
                        QR Poster
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `URGENT BLOOD REQUEST (${r.urgency.toUpperCase()})\n` +
                            `Blood Needed: ${r.unitsNeeded} unit(s) of ${r.bloodGroup} (${r.componentCode.toUpperCase()})\n` +
                            `Hospital: ${r.hospitalName}, ${r.city}${r.locationDetails ? ` (${r.locationDetails})` : ""}\n` +
                            `Directions: https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                              `${r.hospitalName} ${r.locationDetails ?? ""} ${r.city}`
                            )}\n` +
                            `If you can voluntarily donate, please respond on HEMO LINK AI: ${window.location.origin}/requests`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-secondary btn-sm"
                        style={{ borderColor: "rgba(66, 214, 176, 0.45)", color: "var(--color-mint)" }}
                      >
                        <Share2 size={13} aria-hidden="true" />
                        Share on WhatsApp
                      </a>
                      {role === "donor" && (
                        <>
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => void handleRespond(r.id, "accepted")}
                          >
                            Voluntarily Accept
                          </button>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => void handleRespond(r.id, "declined")}
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {(r.requesterUserId === profile?.id || role === "admin" || role === "hospital" || role === "blood_bank") && (
                        <>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => void handleFulfill(r.id)}
                          >
                            Confirm Fulfilled
                          </button>
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => void handleCancel(r.id)}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <EmergencyHelplineStrip />
      <EmergencyQrCardModal request={qrRequest} onClose={() => setQrRequest(null)} />
    </AppLayout>
  );
}
