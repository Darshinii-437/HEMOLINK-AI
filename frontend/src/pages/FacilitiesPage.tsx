import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Crosshair, ExternalLink, MapPin, PhoneCall, Search } from "lucide-react";
import { EmergencyHelplineStrip } from "../components/common/EmergencyHelplineStrip";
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

interface OsmPlace {
  id: string;
  name: string;
  kind: "Blood Bank" | "Hospital";
  lat: number;
  lon: number;
  distanceKm: number;
  address?: string;
  phone?: string;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function FacilitiesPage() {
  const { getToken } = useAuth();
  const { t } = useI18n();
  const [city, setCity] = useState("");
  const [facilities, setFacilities] = useState<FacilitySummary[]>([]);
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const [mapFocus, setMapFocus] = useState<{ lat: number; lon: number; label: string } | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<OsmPlace[]>([]);
  const [searchingNearby, setSearchingNearby] = useState(false);
  const [nearbySearched, setNearbySearched] = useState(false);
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

  // Real inline Overpass API query — stays strictly on this page!
  const fetchNearbyOsm = useCallback(async (lat: number, lon: number) => {
    setSearchingNearby(true);
    setNearbySearched(true);
    setError(null);
    const radius = 15000;
    const query = `
      [out:json][timeout:12];
      (
        node["amenity"="blood_bank"](around:${radius},${lat},${lon});
        way["amenity"="blood_bank"](around:${radius},${lat},${lon});
        node["healthcare"="blood_bank"](around:${radius},${lat},${lon});
        way["healthcare"="blood_bank"](around:${radius},${lat},${lon});
        node["amenity"="hospital"](around:${radius},${lat},${lon});
        way["amenity"="hospital"](around:${radius},${lat},${lon});
      );
      out center 60;
    `;
    try {
      const resp = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: `data=${encodeURIComponent(query)}`,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      if (!resp.ok) throw new Error("Overpass unavailable");
      const json = (await resp.json()) as {
        elements?: Array<{
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };

      const seen = new Set<string>();
      const parsed: OsmPlace[] = [];
      for (const el of json.elements ?? []) {
        const elLat = el.lat ?? el.center?.lat;
        const elLon = el.lon ?? el.center?.lon;
        const name = el.tags?.name?.trim();
        if (elLat == null || elLon == null || !name) continue;
        const dedupKey = `${name.toLowerCase()}|${elLat.toFixed(3)}|${elLon.toFixed(3)}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        const isBank =
          el.tags?.amenity === "blood_bank" ||
          el.tags?.healthcare === "blood_bank" ||
          name.toLowerCase().includes("blood");
        const addrParts = [
          el.tags?.["addr:street"],
          el.tags?.["addr:suburb"],
          el.tags?.["addr:city"],
        ].filter(Boolean);
        parsed.push({
          id: `osm-${el.id}`,
          name,
          kind: isBank ? "Blood Bank" : "Hospital",
          lat: elLat,
          lon: elLon,
          distanceKm: haversineKm(lat, lon, elLat, elLon),
          address: addrParts.length > 0 ? addrParts.join(", ") : undefined,
          phone: el.tags?.phone ?? el.tags?.["contact:phone"],
        });
      }
      parsed.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === "Blood Bank" ? -1 : 1;
        return a.distanceKm - b.distanceKm;
      });
      setNearbyPlaces(parsed.slice(0, 15));
    } catch {
      setError("Could not load nearby map listings right now. Check your internet and try again.");
    } finally {
      setSearchingNearby(false);
    }
  }, []);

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
        setMapFocus({ lat: next.lat, lon: next.lon, label: "Your Live Location" });
        setLocNotice(
          `Live location active (${next.lat.toFixed(4)}, ${next.lon.toFixed(4)} · ±${next.accuracy}m). Showing nearby blood banks & hospitals below.`
        );
        setLocating(false);
        void fetchNearbyOsm(next.lat, next.lon);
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

  const activeLat = mapFocus?.lat ?? coords?.lat ?? 11.0168;
  const activeLon = mapFocus?.lon ?? coords?.lon ?? 76.9558;
  const span = mapFocus ? 0.025 : 0.08;
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${activeLon - span}%2C${activeLat - span * 0.72}%2C${activeLon + span}%2C${activeLat + span * 0.72}&layer=mapnik&marker=${activeLat}%2C${activeLon}`;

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
          disabled={locating || searchingNearby}
        >
          <Crosshair size={15} aria-hidden="true" />
          {locating ? "Locating..." : searchingNearby ? "Finding nearby..." : t("useLiveLocation")}
        </button>
      </div>

      {locNotice && <ErrorBanner variant="info" message={locNotice} onDismiss={() => setLocNotice(null)} />}
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Embedded Interactive Map — NEVER leaves this page */}
      <section className="surface-card card-padded">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
          <h2 style={{ fontSize: "1.05rem" }}>
            {mapFocus ? `Map Focus: ${mapFocus.label}` : "Interactive Blood Bank Map"}
          </h2>
          {coords && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => {
                setMapFocus({ lat: coords.lat, lon: coords.lon, label: "Your Live Location" });
                void fetchNearbyOsm(coords.lat, coords.lon);
              }}
              disabled={searchingNearby}
            >
              <Search size={14} aria-hidden="true" />
              {searchingNearby ? "Searching..." : "Refresh Nearby Below"}
            </button>
          )}
        </div>
        <iframe
          title="Nearby blood banks map"
          src={mapEmbedUrl}
          className="map-frame"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>

      {/* Inline Nearby Results RIGHT BELOW the map (No external navigation except Navigate!) */}
      {(searchingNearby || nearbySearched) && (
        <section className="surface-card card-padded">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <h2 style={{ fontSize: "1.08rem" }}>Nearby Blood Banks &amp; Hospitals (within 15 km)</h2>
              <p style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                Source: Live OpenStreetMap directory — call ahead to confirm blood stock. Use &quot;Show on Map&quot; to inspect inside this page; only &quot;Navigate&quot; opens directions.
              </p>
            </div>
            <StatusBadge tone="teal" label={`${nearbyPlaces.length} found`} showDot={false} />
          </div>

          {searchingNearby ? (
            <div className="empty-state"><p>Searching nearby blood banks and hospitals...</p></div>
          ) : nearbyPlaces.length === 0 ? (
            <div className="empty-state"><p>No mapped blood banks or hospitals returned within 15 km.</p></div>
          ) : (
            <div className="info-grid">
              {nearbyPlaces.map((p) => {
                const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
                return (
                  <article key={p.id} className="info-card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.6rem" }}>
                      <strong>{p.name}</strong>
                      <StatusBadge
                        tone={p.kind === "Blood Bank" ? "red" : "teal"}
                        label={`${p.kind} · ${p.distanceKm.toFixed(1)} km`}
                        showDot={false}
                      />
                    </div>
                    {p.address && (
                      <p style={{ fontSize: "0.82rem", color: "var(--color-text-secondary)" }}>{p.address}</p>
                    )}
                    {p.phone && (
                      <p style={{ fontSize: "0.82rem" }}>Phone: <span className="mono">{p.phone}</span></p>
                    )}
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
                      {p.phone && (
                        <a
                          href={`tel:${p.phone.replace(/[^+\d]/g, "")}`}
                          className="btn-secondary btn-sm"
                          style={{ borderColor: "rgba(66, 214, 176, 0.45)", color: "var(--color-mint)" }}
                        >
                          <PhoneCall size={13} aria-hidden="true" />
                          Call
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => setMapFocus({ lat: p.lat, lon: p.lon, label: p.name })}
                      >
                        <MapPin size={13} aria-hidden="true" />
                        Show on Map
                      </button>
                      <a href={navUrl} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
                        <ExternalLink size={13} aria-hidden="true" />
                        {t("navigateBtn")}
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Registered Platform Facilities */}
      <form
        className="surface-card card-padded"
        onSubmit={handleSearch}
        style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: "0.75rem" }}
      >
        <div className="field-group" style={{ flex: 1, minWidth: 220 }}>
          <label htmlFor="fac-city" className="field-label">Filter HEMO LINK AI Registered Facilities by City</label>
          <input
            id="fac-city"
            className="field-input"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., Coimbatore or Chennai"
          />
        </div>
        <button type="submit" className="btn-primary">{t("searchBtn")}</button>
      </form>

      {facilities.length === 0 ? (
        <div className="surface-card card-padded">
          <div className="empty-state">
            <MapPin size={24} aria-hidden="true" />
            <p>No blood banks or hospitals are registered inside HEMO LINK AI for this filter yet.</p>
          </div>
        </div>
      ) : (
        <div className="info-grid">
          {facilities.map((f) => {
            const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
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
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {f.contactPhone && (
                    <a
                      href={`tel:${f.contactPhone.replace(/[^+\d]/g, "")}`}
                      className="btn-primary btn-sm"
                    >
                      <PhoneCall size={14} aria-hidden="true" />
                      Call
                    </a>
                  )}
                  <a href={navUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                    <ExternalLink size={14} aria-hidden="true" />
                    {t("navigateBtn")}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <EmergencyHelplineStrip />
    </AppLayout>
  );
}
