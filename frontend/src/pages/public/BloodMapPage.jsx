import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Building2,
  Phone,
  ShieldCheck,
  AlertTriangle,
  List,
  Layers,
  Search,
  ExternalLink,
  Droplet,
  Compass,
  ArrowRight,
  LocateFixed,
  Navigation,
  Loader2,
  Globe,
  X,
  Radio,
  Share2,
  Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import {
  requestCurrentPosition,
  watchCurrentPosition,
  haversineKm,
  buildDirectionsUrl,
} from '../../utils/geolocation';

export default function BloodMapPage() {
  const { t } = useApp();
  const [searchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState('map'); // 'map' | 'list'
  const [sourceMode, setSourceMode] = useState('partner'); // 'nearby' | 'partner'
  const [partnerFacilities, setPartnerFacilities] = useState([]);
  const [nearbyHospitals, setNearbyHospitals] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);

  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState(null);
  const [locationError, setLocationError] = useState(null);

  const [userLocation, setUserLocation] = useState(null); // { latitude, longitude, display_name, accuracyMeters }
  const [cityQuery, setCityQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'hospital' | 'blood_bank'
  const [liveTracking, setLiveTracking] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const lastFetchedCoordsRef = useRef(null);

  const loadPartnerNetwork = useCallback(async (coords = null) => {
    try {
      const params = coords ? { lat: coords.latitude, lng: coords.longitude } : {};
      const data = await api.getHospitalNetwork(params);
      const list = data.facilities || [];
      setPartnerFacilities(list);
      if (!coords && list.length > 0) {
        setSelectedFacility((prev) => prev || list[0]);
      }
      setError(null);
    } catch (err) {
      console.error('Failed to load facility network', err);
      setError('Unable to load network coordinates from backend service.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchNearbyAtCoords = useCallback(async (lat, lng, radius, accuracyMeters = null) => {
    setLocating(true);
    setLocationError(null);
    try {
      const data = await api.getNearbyHospitals(lat, lng, radius);
      const resolvedLoc = {
        latitude: lat,
        longitude: lng,
        display_name: data.current_location?.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        city: data.current_location?.city || '',
        state: data.current_location?.state || '',
        accuracyMeters,
      };
      setUserLocation(resolvedLoc);
      const nearbyList = data.nearby_hospitals || [];
      setNearbyHospitals(nearbyList);
      lastFetchedCoordsRef.current = { lat, lng };
      if (Array.isArray(data.partner_facilities)) {
        setPartnerFacilities(data.partner_facilities);
      }
      setSourceMode('nearby');
      setFilterType('all');
      if (nearbyList.length > 0) {
        setSelectedFacility(nearbyList[0]);
      } else if (data.partner_facilities?.length > 0) {
        setSelectedFacility(data.partner_facilities[0]);
        setLocationError(`No OpenStreetMap hospitals found within ${radius} km. Try increasing the radius or view nearest HEMO LINK partners.`);
      } else {
        setSelectedFacility(null);
      }
    } catch (err) {
      console.error('Failed to load nearby hospitals', err);
      setLocationError(err.message || 'Unable to fetch nearby hospitals right now.');
    } finally {
      setLocating(false);
      setLoading(false);
    }
  }, []);

  const handleUseCurrentLocation = useCallback(async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const pos = await requestCurrentPosition();
      await fetchNearbyAtCoords(pos.latitude, pos.longitude, radiusKm, pos.accuracyMeters);
      setLiveTracking(true);
    } catch (err) {
      setLocationError(err.message);
      setLocating(false);
    }
  }, [fetchNearbyAtCoords, radiusKm]);

  const handleSearchCity = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setLiveTracking(false);
    setLocating(true);
    setLocationError(null);
    try {
      const geo = await api.geocodeLocation(cityQuery.trim());
      await fetchNearbyAtCoords(geo.latitude, geo.longitude, radiusKm, null);
    } catch (err) {
      setLocationError(err.message || `Could not locate "${cityQuery}". Try another city or area.`);
      setLocating(false);
    }
  };

  const handleRadiusChange = async (newRadius) => {
    setRadiusKm(newRadius);
    if (userLocation) {
      await fetchNearbyAtCoords(userLocation.latitude, userLocation.longitude, newRadius, userLocation.accuracyMeters);
    }
  };

  const handleClearLocation = () => {
    setLiveTracking(false);
    lastFetchedCoordsRef.current = null;
    setUserLocation(null);
    setNearbyHospitals([]);
    setLocationError(null);
    setSourceMode('partner');
    setFilterType('all');
    loadPartnerNetwork(null);
  };

  const handleCopyShareLink = async () => {
    if (!userLocation) return;
    const shareUrl = `${window.location.origin}/blood-map?lat=${userLocation.latitude}&lng=${userLocation.longitude}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  useEffect(() => {
    if (!liveTracking) return undefined;
    const stopWatch = watchCurrentPosition(
      (pos) => {
        const last = lastFetchedCoordsRef.current;
        const movedKm = last ? haversineKm(last.lat, last.lng, pos.latitude, pos.longitude) : 999;
        if (movedKm === null || movedKm >= 0.15) {
          fetchNearbyAtCoords(pos.latitude, pos.longitude, radiusKm, pos.accuracyMeters);
        }
      },
      (err) => {
        setLocationError(err.message);
        setLiveTracking(false);
      }
    );
    return () => stopWatch();
  }, [liveTracking, radiusKm, fetchNearbyAtCoords]);

  useEffect(() => {
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const queryParam = searchParams.get('q');

    loadPartnerNetwork();

    if (latParam && lngParam) {
      const latNum = Number(latParam);
      const lngNum = Number(lngParam);
      if (!Number.isNaN(latNum) && !Number.isNaN(lngNum)) {
        fetchNearbyAtCoords(latNum, lngNum, radiusKm);
      }
    } else if (queryParam) {
      setCityQuery(queryParam);
      api.geocodeLocation(queryParam)
        .then((geo) => fetchNearbyAtCoords(geo.latitude, geo.longitude, radiusKm))
        .catch((err) => setLocationError(err.message));
    } else {
      // Automatically request browser live location on open so nearby hospitals appear right away
      handleUseCurrentLocation();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const activeList = sourceMode === 'nearby' && userLocation ? nearbyHospitals : partnerFacilities;

  const filteredFacilities = activeList.filter((f) => {
    if (filterType === 'all') return true;
    return f.facility_type === filterType;
  });

  // Switch selected facility gracefully when changing source tab or filter
  useEffect(() => {
    if (filteredFacilities.length === 0) {
      setSelectedFacility(null);
    } else if (!selectedFacility || !filteredFacilities.some((f) => f.id === selectedFacility.id)) {
      setSelectedFacility(filteredFacilities[0]);
    }
  }, [sourceMode, filterType, activeList.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Calculate dynamic bounds across visible markers + user location
  const markerPoints = [
    ...filteredFacilities.map((f) => ({ lat: f.latitude, lng: f.longitude })),
    ...(userLocation ? [{ lat: userLocation.latitude, lng: userLocation.longitude }] : []),
  ].filter((p) => p.lat !== null && p.lat !== undefined && p.lng !== null && p.lng !== undefined);

  const lats = markerPoints.map((p) => Number(p.lat));
  const lngs = markerPoints.map((p) => Number(p.lng));
  const minLat = lats.length > 0 ? Math.min(...lats) - 0.015 : 40.67;
  const maxLat = lats.length > 0 ? Math.max(...lats) + 0.015 : 40.82;
  const minLng = lngs.length > 0 ? Math.min(...lngs) - 0.015 : -74.02;
  const maxLng = lngs.length > 0 ? Math.max(...lngs) + 0.015 : -73.93;

  const getCanvasCoords = (lat, lng) => {
    if (lat === null || lat === undefined || lng === null || lng === undefined) {
      return { top: '50%', left: '50%' };
    }
    const latSpan = maxLat - minLat || 0.05;
    const lngSpan = maxLng - minLng || 0.05;
    const yPct = 100 - ((Number(lat) - minLat) / latSpan) * 76 - 12;
    const xPct = ((Number(lng) - minLng) / lngSpan) * 76 + 12;
    return {
      top: `${Math.max(10, Math.min(88, yPct))}%`,
      left: `${Math.max(10, Math.min(88, xPct))}%`,
    };
  };

  const getStockBadgeColor = (units) => {
    if (units > 20) return 'bg-emerald-500 text-white';
    if (units >= 10) return 'bg-amber-500 text-white';
    return 'bg-red-600 text-white animate-pulse';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

      {/* Page Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-100 text-blue-700 border border-blue-200">
            <Compass className="w-3 h-3 text-blue-600" />
            <span>Live GPS &amp; Regional Hospital Radar</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('map_title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {t('map_subtitle')}
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'map'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t('map_view_toggle_map')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'list'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>{t('map_view_toggle_list')}</span>
          </button>
        </div>
      </div>

      {/* Live Location & Nearby Hospital Lookup Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-all shrink-0"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            <span>{locating ? 'Locating Nearby Hospitals...' : 'Use My Current Location'}</span>
          </button>

          <form onSubmit={handleSearchCity} className="flex-1 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Or enter any city, locality, or pincode (e.g. Chennai, Bengaluru, Mumbai)..."
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <select
              value={radiusKm}
              onChange={(e) => handleRadiusChange(Number(e.target.value))}
              aria-label="Search radius"
              className="px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value={5}>Within 5 km</option>
              <option value={10}>Within 10 km</option>
              <option value={25}>Within 25 km</option>
              <option value={50}>Within 50 km</option>
            </select>

            <button
              type="submit"
              disabled={locating || !cityQuery.trim()}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold transition-colors shrink-0"
            >
              Find Nearby
            </button>
          </form>
        </div>

        {/* Active Location Banner */}
        {userLocation && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse shrink-0"></span>
              <span>
                <strong>Current Location:</strong> {userLocation.display_name}{' '}
                <span className="font-mono text-[11px] text-emerald-700">
                  ({userLocation.latitude.toFixed(4)}, {userLocation.longitude.toFixed(4)})
                </span>
                {' '}— <strong>{nearbyHospitals.length}</strong> nearby facilities found within {radiusKm} km.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLiveTracking((v) => !v)}
                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                  liveTracking
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Radio className={`w-3 h-3 ${liveTracking ? 'animate-pulse' : ''}`} />
                <span>{liveTracking ? 'Live GPS: ON' : 'Live GPS: OFF'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white border border-emerald-300 rounded-lg text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                {copiedLink ? <Check className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
                <span>{copiedLink ? 'Link Copied' : 'Copy Live Link'}</span>
              </button>
              <a
                href={`https://www.google.com/maps/search/hospitals/@${userLocation.latitude},${userLocation.longitude},14z`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white border border-emerald-300 rounded-lg text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <Globe className="w-3 h-3" />
                <span>Open Area in Maps</span>
              </a>
              <button
                type="button"
                onClick={handleClearLocation}
                className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-slate-900"
              >
                <X className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {locationError && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{locationError}</span>
          </div>
        )}
      </div>

      {/* Filter Tabs & Dataset Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {userLocation && (
            <div className="flex items-center space-x-1.5 pr-3 mr-1 border-r border-slate-200">
              <button
                type="button"
                onClick={() => setSourceMode('nearby')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  sourceMode === 'nearby'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                Nearby Hospitals ({nearbyHospitals.length})
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('partner')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  sourceMode === 'partner'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                HEMO LINK Stock Network ({partnerFacilities.length})
              </button>
            </div>
          )}

          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Type:</span>
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              filterType === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All ({activeList.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('hospital')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              filterType === 'hospital' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Hospitals ({activeList.filter((f) => f.facility_type === 'hospital').length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('blood_bank')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              filterType === 'blood_bank' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Blood Banks ({activeList.filter((f) => f.facility_type === 'blood_bank').length})
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          {userLocation && (
            <span className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200"></span>
              <span>Your Location</span>
            </span>
          )}
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span>Hospital</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600"></span>
            <span>Blood Bank</span>
          </span>
        </div>
      </div>

      {loading && (
        <div className="py-24 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
          <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500">Loading verified facilities and live GPS telemetry...</p>
        </div>
      )}

      {error && !loading && (
        <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center space-y-2">
          <AlertTriangle className="w-8 h-8 text-red-600 mx-auto" />
          <p className="text-xs font-bold text-red-800">{error}</p>
        </div>
      )}

      {/* Map View */}
      {!loading && !error && viewMode === 'map' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Interactive Map Canvas Container */}
          <div className="lg:col-span-2 relative bg-slate-900 border border-slate-800 rounded-3xl h-[540px] overflow-hidden shadow-xl">

            {/* Grid Pattern Background */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: 'radial-gradient(circle, #94a3b8 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* Corridor Vectors */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-35">
              <path
                d="M 50 120 Q 250 180 450 250 T 700 400"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <path
                d="M 120 450 Q 300 300 550 200 T 800 120"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            </svg>

            {/* Map Overlay Badge */}
            <div className="absolute top-4 left-4 z-10 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white backdrop-blur-md">
              <p className="font-bold flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>
                  {sourceMode === 'nearby' && userLocation
                    ? `Live Nearby Hospitals (${radiusKm} km radius)`
                    : 'HEMO LINK Partner Corridor Network'}
                </span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Click any marker pin to inspect distance, address, phone &amp; directions
              </p>
            </div>

            {/* User Live Location Pin */}
            {userLocation && (() => {
              const userPos = getCanvasCoords(userLocation.latitude, userLocation.longitude);
              return (
                <div
                  style={{ top: userPos.top, left: userPos.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
                >
                  <div className="relative flex flex-col items-center">
                    <span className="w-10 h-10 rounded-full bg-emerald-500/30 animate-ping absolute"></span>
                    <div className="w-7 h-7 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center text-[9px] font-black text-white">
                      YOU
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Facility Markers */}
            {filteredFacilities.slice(0, 35).map((fac) => {
              const pos = getCanvasCoords(fac.latitude, fac.longitude);
              const isSelected = selectedFacility?.id === fac.id;
              const isLiveOsm = sourceMode === 'nearby' && !fac.is_partner;
              const badgeClass = isLiveOsm
                ? 'bg-slate-950 text-emerald-300 border border-emerald-500/60'
                : getStockBadgeColor(fac.total_available_units || 0);

              return (
                <div
                  key={fac.id}
                  style={{ top: pos.top, left: pos.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer group"
                  onClick={() => setSelectedFacility(fac)}
                >
                  <div className="relative">
                    {isSelected && (
                      <span className="absolute -inset-2 rounded-full bg-red-500/40 animate-ping"></span>
                    )}

                    <div
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 ${
                        isSelected
                          ? 'ring-4 ring-white bg-red-600 text-white'
                          : fac.facility_type === 'blood_bank'
                          ? 'bg-red-700 text-white'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      {fac.facility_type === 'blood_bank' ? (
                        <Droplet className="w-4 h-4 fill-current" />
                      ) : (
                        <Building2 className="w-4 h-4" />
                      )}
                    </div>

                    <span
                      className={`absolute -top-2.5 -right-3 px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold shadow-md whitespace-nowrap ${badgeClass}`}
                    >
                      {fac.distance_km !== null && fac.distance_km !== undefined
                        ? `${fac.distance_km}km`
                        : fac.total_available_units ?? '•'}
                    </span>
                  </div>

                  {/* Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-slate-950/95 border border-slate-700 text-white text-[11px] font-semibold py-1 px-2.5 rounded-md whitespace-nowrap shadow-xl pointer-events-none z-40">
                    {fac.name}
                    {fac.distance_km !== null && fac.distance_km !== undefined ? ` • ${fac.distance_km} km` : ''}
                  </div>
                </div>
              );
            })}

          </div>

          {/* Selected Facility Detail Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-6">
            {selectedFacility ? (
              <div className="space-y-5">

                {/* Header */}
                <div className="space-y-1 pb-4 border-b border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                      {selectedFacility.facility_type === 'blood_bank'
                        ? 'Regional Blood Bank'
                        : selectedFacility.facility_type === 'clinic'
                        ? 'Medical Clinic'
                        : 'Hospital'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {selectedFacility.distance_km !== null && selectedFacility.distance_km !== undefined && (
                        <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          {selectedFacility.distance_km} km away
                        </span>
                      )}
                      {selectedFacility.is_partner ? (
                        <span className="flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Partner</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                          Live OSM
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug pt-1">
                    {selectedFacility.name}
                  </h3>
                  <p className="text-xs text-slate-500 flex items-start space-x-1.5 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      {selectedFacility.address || selectedFacility.city || 'Coordinates verified on map'}
                    </span>
                  </p>
                </div>

                {/* Partner Stock vs OSM Metadata */}
                {selectedFacility.is_partner ? (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Available Units</span>
                      <p className={`text-xl font-black font-mono mt-0.5 ${
                        selectedFacility.total_available_units > 20
                          ? 'text-emerald-600'
                          : selectedFacility.total_available_units > 10
                          ? 'text-amber-600'
                          : 'text-red-600'
                      }`}>
                        {selectedFacility.total_available_units} units
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Reserved Stock</span>
                      <p className="text-xl font-black font-mono text-slate-700 mt-0.5">
                        {selectedFacility.total_reserved_units || 0} units
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Coordinates</span>
                      <p className="text-xs font-bold font-mono text-slate-800 mt-1">
                        {Number(selectedFacility.latitude).toFixed(4)}, {Number(selectedFacility.longitude).toFixed(4)}
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Emergency Access</span>
                      <p className="text-xs font-bold text-slate-800 mt-1">
                        {selectedFacility.emergency_capable ? '24/7 Emergency' : 'Standard Care'}
                      </p>
                    </div>
                  </div>
                )}

                {selectedFacility.near_expiry_units > 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p>
                      <strong>Near-Expiry Warning:</strong> {selectedFacility.near_expiry_units} units expire within 7 days.
                    </p>
                  </div>
                )}

                {/* Contact Phone */}
                <div className="p-3.5 bg-slate-50 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Contact / Dispatch</span>
                    <p className="font-mono font-bold text-slate-800">
                      {selectedFacility.contact_phone || 'Not listed on OpenStreetMap'}
                    </p>
                  </div>
                  {selectedFacility.contact_phone && (
                    <a
                      href={`tel:${selectedFacility.contact_phone}`}
                      className="p-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                      title="Direct Call"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="space-y-2 pt-2">
                  <a
                    href={buildDirectionsUrl(
                      selectedFacility.latitude,
                      selectedFacility.longitude,
                      userLocation?.latitude ?? null,
                      userLocation?.longitude ?? null
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-colors shadow-xs"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Get Directions in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <Link
                    to={
                      selectedFacility.is_partner
                        ? `/emergency-request?facility_id=${selectedFacility.id}`
                        : `/emergency-request`
                    }
                    className="w-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-colors shadow-xs"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Request Emergency Supply</span>
                  </Link>

                  {selectedFacility.is_partner && (
                    <Link
                      to={`/find-blood?city=${encodeURIComponent(selectedFacility.city)}`}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      <span>View All Batches at this Center</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>

              </div>
            ) : (
              <div className="py-20 text-center text-slate-400 text-xs">
                Select a hospital marker on the map or use your current location to inspect nearby facilities.
              </div>
            )}
          </div>

        </div>
      )}

      {/* Accessible List View */}
      {!loading && !error && viewMode === 'list' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Facility Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Address / City</th>
                  <th className="py-3 px-4">Distance</th>
                  <th className="py-3 px-4">{sourceMode === 'nearby' ? 'Emergency / Phone' : 'Available Stock'}</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFacilities.map((fac) => (
                  <tr key={fac.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{fac.name}</div>
                      {fac.is_partner ? (
                        <span className="text-[10px] text-emerald-600 font-semibold flex items-center space-x-1 mt-0.5">
                          <ShieldCheck className="w-3 h-3" />
                          <span>HEMO LINK Partner</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">OpenStreetMap Live</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-600">
                      {fac.facility_type.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                      <div>{fac.city || 'Local Area'}</div>
                      <div className="text-[10px] text-slate-400 truncate">{fac.address}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                      {fac.distance_km !== null && fac.distance_km !== undefined ? `${fac.distance_km} km` : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      {fac.is_partner ? (
                        <span className={`font-mono font-bold px-2 py-0.5 rounded text-xs ${
                          fac.total_available_units > 20
                            ? 'bg-emerald-100 text-emerald-800'
                            : fac.total_available_units > 10
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {fac.total_available_units} units
                        </span>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="text-[11px] font-semibold text-slate-700">
                            {fac.emergency_capable ? 'Emergency Care' : 'Medical Facility'}
                          </div>
                          {fac.contact_phone && (
                            <a href={`tel:${fac.contact_phone}`} className="font-mono text-[11px] text-blue-600 hover:underline">
                              {fac.contact_phone}
                            </a>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <a
                        href={buildDirectionsUrl(
                          fac.latitude,
                          fac.longitude,
                          userLocation?.latitude ?? null,
                          userLocation?.longitude ?? null
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Directions</span>
                      </a>
                      <Link
                        to={fac.is_partner ? `/emergency-request?facility_id=${fac.id}` : `/emergency-request`}
                        className="inline-block bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Request Blood
                      </Link>
                    </td>
                  </tr>
                ))}
                {filteredFacilities.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No facilities matched this filter within {radiusKm} km. Try widening the radius or clearing filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
