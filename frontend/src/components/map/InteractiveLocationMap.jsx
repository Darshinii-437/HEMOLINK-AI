import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Maximize2, Layers, ZoomIn } from 'lucide-react';
import { buildDirectionsUrl } from '../../utils/geolocation';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const TILE_LAYERS = {
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 19,
  },
};

export default function InteractiveLocationMap({
  facilities = [],
  userLocation = null,
  selectedFacility = null,
  onSelectFacility,
  radiusKm = 10,
  focusTrigger = 0,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const overlayGroupRef = useRef(null);
  const markerByIdRef = useRef({});
  const lastFittedKeyRef = useRef('');

  const [layerMode, setLayerMode] = useState('street'); // 'street' | 'satellite'

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = userLocation
      ? [userLocation.latitude, userLocation.longitude]
      : [13.0827, 80.2707];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: userLocation ? 14 : 12,
      zoomControl: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      touchZoom: true,
      maxZoom: 19,
      minZoom: 3,
    });

    const tileConfig = TILE_LAYERS.street;
    const tileLayer = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      maxZoom: tileConfig.maxZoom,
    }).addTo(map);

    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);
    const overlayGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    overlayGroupRef.current = overlayGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Swap Street vs Satellite tiles cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[layerMode];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [layerMode]);

  // Render user location, radius circle, and all facility markers
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markerByIdRef.current = {};

    const boundsPoints = [];

    if (userLocation?.latitude != null && userLocation?.longitude != null) {
      const uLat = Number(userLocation.latitude);
      const uLng = Number(userLocation.longitude);
      boundsPoints.push([uLat, uLng]);

      // Search radius outline
      L.circle([uLat, uLng], {
        radius: radiusKm * 1000,
        color: '#10b981',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: '#10b981',
        fillOpacity: 0.05,
        interactive: false,
      }).addTo(group);

      // GPS accuracy halo if reported
      if (userLocation.accuracyMeters && userLocation.accuracyMeters > 0) {
        L.circle([uLat, uLng], {
          radius: Math.min(userLocation.accuracyMeters, 1500),
          color: '#059669',
          weight: 1,
          fillColor: '#34d399',
          fillOpacity: 0.18,
          interactive: false,
        }).addTo(group);
      }

      const userIcon = L.divIcon({
        className: 'hemo-user-pin',
        html: `
          <div style="position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;">
            <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(16,185,129,0.35);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
            <span style="position:relative;width:28px;height:28px;border-radius:9999px;background:#059669;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.4);color:#ffffff;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;letter-spacing:0.03em;">YOU</span>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const uMarker = L.marker([uLat, uLng], { icon: userIcon, zIndexOffset: 1000 }).addTo(group);
      uMarker.bindPopup(`
        <div style="font-family:system-ui,sans-serif;min-width:190px;">
          <div style="font-size:10px;font-weight:700;color:#059669;text-transform:uppercase;">Your Live Location</div>
          <div style="font-size:12px;font-weight:700;color:#0f172a;margin-top:2px;">${escapeHtml(userLocation.display_name || 'Current Position')}</div>
          <div style="font-size:11px;color:#475569;margin-top:3px;font-family:monospace;">${uLat.toFixed(5)}, ${uLng.toFixed(5)}</div>
        </div>
      `);
    }

    facilities.forEach((fac) => {
      if (fac.latitude == null || fac.longitude == null) return;
      const lat = Number(fac.latitude);
      const lng = Number(fac.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      boundsPoints.push([lat, lng]);
      const isSelected = selectedFacility?.id === fac.id;
      const isBloodBank = fac.facility_type === 'blood_bank';
      const bgColor = isSelected ? '#dc2626' : isBloodBank ? '#b91c1c' : '#2563eb';
      const symbol = isBloodBank ? 'B' : 'H';
      const badgeLabel =
        fac.distance_km !== null && fac.distance_km !== undefined
          ? `${fac.distance_km}km`
          : fac.total_available_units != null
          ? `${fac.total_available_units}u`
          : '';

      const facIcon = L.divIcon({
        className: 'hemo-facility-pin',
        html: `
          <div style="position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;">
            ${
              badgeLabel
                ? `<span style="margin-bottom:2px;padding:1px 6px;border-radius:9999px;background:#0f172a;color:#f8fafc;border:1px solid rgba(255,255,255,0.28);font-size:9px;font-weight:700;font-family:monospace;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.35);">${escapeHtml(badgeLabel)}</span>`
                : ''
            }
            <div style="width:${isSelected ? '36px' : '30px'};height:${isSelected ? '36px' : '30px'};border-radius:10px;background:${bgColor};border:${isSelected ? '3px solid #ffffff' : '2px solid #ffffff'};box-shadow:0 4px 12px rgba(0,0,0,0.42);color:#ffffff;font-weight:900;font-size:${isSelected ? '14px' : '12px'};display:flex;align-items:center;justify-content:center;transition:transform 0.15s;">
              ${symbol}
            </div>
          </div>
        `,
        iconSize: [44, 52],
        iconAnchor: [22, 48],
        popupAnchor: [0, -44],
      });

      const marker = L.marker([lat, lng], {
        icon: facIcon,
        zIndexOffset: isSelected ? 900 : 200,
      }).addTo(group);

      const dirUrl = buildDirectionsUrl(
        lat,
        lng,
        userLocation?.latitude ?? null,
        userLocation?.longitude ?? null
      );

      const distLine =
        fac.distance_km !== null && fac.distance_km !== undefined
          ? `<span style="display:inline-block;padding:1px 6px;border-radius:9999px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:700;margin-left:6px;">${escapeHtml(fac.distance_km)} km away</span>`
          : '';

      const phoneLine = fac.contact_phone
        ? `<div style="margin-top:4px;font-size:11px;"><a href="tel:${escapeHtml(fac.contact_phone)}" style="color:#2563eb;text-decoration:none;font-weight:600;">Call: ${escapeHtml(fac.contact_phone)}</a></div>`
        : '';

      marker.bindPopup(`
        <div style="font-family:system-ui,sans-serif;min-width:210px;max-width:260px;">
          <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">
            ${escapeHtml(fac.facility_type.replace('_', ' '))}${distLine}
          </div>
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:3px;line-height:1.25;">
            ${escapeHtml(fac.name)}
          </div>
          <div style="font-size:11px;color:#475569;margin-top:4px;line-height:1.35;">
            ${escapeHtml(fac.address || fac.city || `${lat.toFixed(4)}, ${lng.toFixed(4)}`)}
          </div>
          ${phoneLine}
          <div style="margin-top:8px;">
            <a href="${escapeHtml(dirUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:5px 10px;border-radius:8px;background:#2563eb;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;">
              Directions in Google Maps
            </a>
          </div>
        </div>
      `);

      marker.on('click', () => {
        onSelectFacility?.(fac);
      });

      markerByIdRef.current[fac.id] = marker;
    });

    // Auto-fit view smoothly whenever location or dataset changes meaningfully
    const fitKey = [
      userLocation ? `${userLocation.latitude.toFixed(4)},${userLocation.longitude.toFixed(4)}` : 'none',
      radiusKm,
      facilities.length,
      facilities[0]?.id ?? '',
    ].join('|');

    if (boundsPoints.length > 0 && lastFittedKeyRef.current !== fitKey) {
      lastFittedKeyRef.current = fitKey;
      if (userLocation && facilities.length > 0) {
        // Fit user + nearest 12 markers so zoom stays detailed & readable
        const nearestSubset = [
          [Number(userLocation.latitude), Number(userLocation.longitude)],
          ...facilities
            .slice(0, 12)
            .filter((f) => f.latitude != null && f.longitude != null)
            .map((f) => [Number(f.latitude), Number(f.longitude)]),
        ];
        map.fitBounds(L.latLngBounds(nearestSubset), { padding: [48, 48], maxZoom: 15, animate: true });
      } else if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 15, { animate: true });
      } else {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [45, 45], maxZoom: 15, animate: true });
      }
    }
  }, [facilities, userLocation, selectedFacility, radiusKm, onSelectFacility]);

  // Smoothly fly & zoom to street level when user focuses a facility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedFacility?.latitude || !selectedFacility?.longitude || focusTrigger === 0) return;

    const lat = Number(selectedFacility.latitude);
    const lng = Number(selectedFacility.longitude);
    map.flyTo([lat, lng], 17, { duration: 0.75 });
    const marker = markerByIdRef.current[selectedFacility.id];
    if (marker) {
      setTimeout(() => marker.openPopup(), 350);
    }
  }, [focusTrigger, selectedFacility]);

  const handleZoomToUser = () => {
    if (!mapRef.current || !userLocation) return;
    mapRef.current.flyTo([Number(userLocation.latitude), Number(userLocation.longitude)], 16, {
      duration: 0.7,
    });
  };

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    const pts = [
      ...(userLocation ? [[Number(userLocation.latitude), Number(userLocation.longitude)]] : []),
      ...facilities
        .filter((f) => f.latitude != null && f.longitude != null)
        .map((f) => [Number(f.latitude), Number(f.longitude)]),
    ];
    if (pts.length > 0) {
      map.fitBounds(L.latLngBounds(pts), { padding: [45, 45], maxZoom: 15, animate: true });
    }
  };

  const handleZoomSelected = () => {
    if (!mapRef.current || !selectedFacility?.latitude || !selectedFacility?.longitude) return;
    mapRef.current.flyTo([Number(selectedFacility.latitude), Number(selectedFacility.longitude)], 17, {
      duration: 0.7,
    });
    const marker = markerByIdRef.current[selectedFacility.id];
    if (marker) marker.openPopup();
  };

  return (
    <div className="relative rounded-3xl overflow-hidden border border-slate-300 shadow-xl bg-slate-100 h-[540px] z-0">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top-Right Street / Satellite Switcher */}
      <div className="absolute top-3 right-3 z-[400] flex items-center bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-1 shadow-md">
        <button
          type="button"
          onClick={() => setLayerMode('street')}
          className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
            layerMode === 'street' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3 h-3" />
          <span>Street Map</span>
        </button>
        <button
          type="button"
          onClick={() => setLayerMode('satellite')}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
            layerMode === 'satellite' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          Satellite
        </button>
      </div>

      {/* Bottom-Right Quick Zoom / Recenter Controls */}
      <div className="absolute bottom-4 right-3 z-[400] flex flex-col gap-2">
        {userLocation && (
          <button
            type="button"
            onClick={handleZoomToUser}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-lg transition-colors"
            title="Zoom closely to your current GPS position"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>Zoom to Me</span>
          </button>
        )}

        {selectedFacility?.latitude != null && (
          <button
            type="button"
            onClick={handleZoomSelected}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold shadow-lg transition-colors"
            title="Zoom to street level on selected hospital"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>Zoom to Selected</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleFitAll}
          className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-[11px] font-bold shadow-md transition-colors"
          title="Fit all hospitals in view"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Fit All</span>
        </button>
      </div>
    </div>
  );
}
