import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Crosshair, ExternalLink, MapPin } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { listVerifiedFacilities } from "../services/platformApi";
import { ROLE_LABELS } from "../types/auth";
import type { FacilitySummary } from "../types/domain";
import { mapAuthError } from "../utils/authErrors";

interface UserCoords {
  lat: number;
  lon: number;
  accuracy: number;
}

export function FacilitiesPage() {
  const { getToken } = useAuth();
  const { t } = useI18n();
  const [city, setCity] = useState("");
  const [facilities, setFacilities] = useState<FacilitySummary[]>([]);
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locNotice, setLocNotice] = useState<string | null>(null);

  const load = useCallback(
    async (filterCity?: string) => {
      try {
        setError(null);
        const list = await listVerifiedFacilities(getToken, filterCity);
        setFacilities(list);
      } catch (err) {
        setError(mapAuthError(err).message);
      }
    },
    [getToken]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const handleUseLiveLocation = () => {
    setLocNotice(null);
    setError(null);
    if (!("geolocation" in navigator)) {
      setError("Live GPS location is not supported in this browser. Search by city instead.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next: UserCoords = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        };
        setCoords(next);
        setLocNotice(
          `Live location active (${next.lat.toFixed(4)}, ${next.lon.toFixed(4)} · ±${next.accuracy}m).`
        );
        setLocating(false);
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError(
            "Location permission was denied. Allow location access in your browser address bar, or filter by city."
          );
        } else {
          setError("Unable to retrieve your current GPS location. Please try again or search by city.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    void load(city);
  };

  // Interactive embedded OpenStreetMap centered on live GPS coords (or India overview before permission)
  const mapEmbedUrl = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lon - 0.05}%2C${coords.lat - 0.035}%2C${coords.lon + 0.05}%2C${coords.lat + 0.035}&layer=mapnik&marker=${coords.lat}%2C${coords.lon}`
    : `https://www.openstreetmap.org/export/embed.html?bbox=79.9%2C12.8%2C80.5%2C13.3&layer=mapnik`;

  const nearbyHospitalsSearchUrl = coords
    ? `https://www.google.com/maps/search/blood+bank+near+${coords.lat},${coords.lon}`
    : `https://www.google.com/maps/search/blood+bank+${encodeURIComponent(city || "near me")}`;

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navFacilities")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {t("facilitiesSub")}
          </p>
        </div>
        <button
          type="button"
          className="btn-primary btn-sm"
          onClick={handleUseLiveLocation}
          disabled={locating}
        >
          <Crosshair size={15} aria-hidden="true" />
          {locating ? "..." : coords ? t("useLiveLocation") : t("useLiveLocation")}
        </button>
      </div>

      {locNotice && <ErrorBanner variant="info" message={locNotice} onDismiss={() => setLocNotice(null)} />}
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <section className="surface-card card-padded">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
          <h2 style={{ fontSize: "1.05rem" }}>
            {coords ? "Interactive Map — Your Live Location" : "Interactive Location Map"}
          </h2>
          <a
            href={nearbyHospitalsSearchUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary btn-sm"
          >
            <ExternalLink size={14} aria-hidden="true" />
            Search Nearby Blood Banks on Google Maps
          </a>
        </div>
        <iframe
          title="Nearby blood banks map"
          src={mapEmbedUrl}
          className="map-frame"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>

      <form
        className="surface-card card-padded"
        onSubmit={handleSearch}
        style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: "0.75rem" }}
      >
        <div className="field-group" style={{ flex: 1, minWidth: 220 }}>
          <label htmlFor="fac-city" className="field-label">Filter Verified Facilities by City</label>
          <input
            id="fac-city"
            className="field-input"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., Chennai"
          />
        </div>
        <button type="submit" className="btn-primary">{t("searchBtn")}</button>
      </form>

      {facilities.length === 0 ? (
        <div className="surface-card card-padded">
          <div className="empty-state">
            <MapPin size={24} aria-hidden="true" />
            <p>No verified hospitals or blood banks are registered on the platform for this filter yet.</p>
          </div>
        </div>
      ) : (
        <div className="info-grid">
          {facilities.map((f) => {
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${f.organizationName} ${f.address ?? ""} ${f.city}`
            )}`;
            return (
              <article key={f.userId} className="surface-card card-padded">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
                  <div>
                    <h2 style={{ fontSize: "1.08rem" }}>{f.organizationName}</h2>
                    <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
                      {ROLE_LABELS[f.role]} · License <span className="mono">{f.licenseNumber}</span>
                    </p>
                  </div>
                  <StatusBadge
                    tone={f.freshness === "live" ? "mint" : f.freshness === "recently_updated" ? "teal" : "amber"}
                    label={
                      f.freshness === "live"
                        ? t("freshnessLive")
                        : f.freshness === "recently_updated"
                          ? t("freshnessRecent")
                          : t("freshnessStale")
                    }
                  />
                </div>
                <p style={{ fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
                  {f.address ? `${f.address}, ` : ""}{f.city}
                </p>
                <p style={{ fontSize: "0.84rem" }}>
                  Available units: <strong>{f.availableUnitsTotal}</strong>
                  {f.contactPhone ? ` · Contact: ${f.contactPhone}` : ""}
                </p>
                <div>
                  <a href={mapsUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                    <ExternalLink size={14} aria-hidden="true" />
                    {t("navigateBtn")}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
