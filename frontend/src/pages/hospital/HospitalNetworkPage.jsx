import React, { useState, useEffect, useCallback } from 'react';
import {
  Network,
  Building2,
  Droplet,
  ShieldCheck,
  ShieldAlert,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  LocateFixed,
  Navigation,
  Search,
  Loader2,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api';
import { requestCurrentPosition, buildDirectionsUrl } from '../../utils/geolocation';

export default function HospitalNetworkPage() {
  const [networkData, setNetworkData] = useState(null);
  const [nearbyHospitals, setNearbyHospitals] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [cityQuery, setCityQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);

  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [typeFilter, setTypeFilter] = useState('all');

  const loadNetwork = useCallback(async (coords = null) => {
    setLoading(true);
    try {
      const params = coords ? { lat: coords.latitude, lng: coords.longitude } : {};
      const data = await api.getHospitalNetwork(params);
      setNetworkData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNetwork();
    requestCurrentPosition()
      .then((pos) => fetchNearby(pos.latitude, pos.longitude, radiusKm))
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchNearby = async (lat, lng, radius) => {
    setLocating(true);
    setLocationError(null);
    try {
      const data = await api.getNearbyHospitals(lat, lng, radius);
      setUserLocation({
        latitude: lat,
        longitude: lng,
        display_name: data.current_location?.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      });
      setNearbyHospitals(data.nearby_hospitals || []);
      if (Array.isArray(data.partner_facilities)) {
        setNetworkData((prev) => ({
          ...(prev || {}),
          network_count: data.partner_facilities.length,
          hospitals_count: data.partner_facilities.filter((f) => f.facility_type === 'hospital').length,
          blood_banks_count: data.partner_facilities.filter((f) => f.facility_type === 'blood_bank').length,
          facilities: data.partner_facilities,
        }));
      }
    } catch (err) {
      setLocationError(err.message || 'Unable to query nearby hospitals.');
    } finally {
      setLocating(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const pos = await requestCurrentPosition();
      await fetchNearby(pos.latitude, pos.longitude, radiusKm);
    } catch (err) {
      setLocationError(err.message);
      setLocating(false);
    }
  };

  const handleSearchArea = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setLocating(true);
    setLocationError(null);
    try {
      const geo = await api.geocodeLocation(cityQuery.trim());
      await fetchNearby(geo.latitude, geo.longitude, radiusKm);
    } catch (err) {
      setLocationError(err.message || `Could not locate "${cityQuery}".`);
      setLocating(false);
    }
  };

  const filteredFacilities = networkData?.facilities?.filter((f) => {
    if (typeFilter === 'all') return true;
    return f.facility_type === typeFilter;
  }) || [];

  const filteredNearby = nearbyHospitals.filter((f) => {
    if (typeFilter === 'all') return true;
    return f.facility_type === typeFilter;
  });

  return (
    <div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Network className="w-4 h-4" />
            <span>Regional Healthcare Directory &amp; Live Proximity</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Hospital &amp; Blood Bank Network
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Access live nearby hospitals around your current GPS location alongside verified HEMO LINK stock partners.
          </p>
        </div>

        <button
          onClick={() => loadNetwork(userLocation)}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs self-start sm:self-auto"
          title="Refresh Network"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
        </button>
      </div>

      {/* Live Location Finder Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="inline-flex items-center justify-center space-x-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold transition-colors shrink-0"
          >
            {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
            <span>{locating ? 'Finding Nearby Hospitals...' : 'Use Current Location'}</span>
          </button>

          <form onSubmit={handleSearchArea} className="flex-1 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Or enter area / city (e.g. Chennai, Bengaluru)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={radiusKm}
              onChange={(e) => {
                const next = Number(e.target.value);
                setRadiusKm(next);
                if (userLocation) fetchNearby(userLocation.latitude, userLocation.longitude, next);
              }}
              className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg text-slate-800"
            >
              <option value={5}>5 km radius</option>
              <option value={10}>10 km radius</option>
              <option value={25}>25 km radius</option>
              <option value={50}>50 km radius</option>
            </select>

            <button
              type="submit"
              disabled={locating || !cityQuery.trim()}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold shrink-0"
            >
              Search Nearby
            </button>
          </form>
        </div>

        {userLocation && (
          <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Active Location:</strong> {userLocation.display_name} ({userLocation.latitude.toFixed(4)}, {userLocation.longitude.toFixed(4)}) •{' '}
              <strong>{nearbyHospitals.length}</strong> live hospitals found within {radiusKm} km.
            </span>
            <a
              href={`https://www.google.com/maps/search/hospitals/@${userLocation.latitude},${userLocation.longitude},14z`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 font-bold text-emerald-800 hover:underline"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {locationError && (
          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{locationError}</span>
          </div>
        )}
      </div>

      {/* Network Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">
              {userLocation ? 'Live Nearby Hospitals' : 'Total Partner Facilities'}
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {userLocation ? nearbyHospitals.length : (networkData?.network_count ?? '--')}
            </p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Network className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Partner Hospitals</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{networkData?.hospitals_count ?? '--'}</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Regional Blood Banks</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{networkData?.blood_banks_count ?? '--'}</p>
          </div>
          <div className="p-3 bg-red-50 text-red-600 rounded-lg">
            <Droplet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Type Filter Buttons */}
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setTypeFilter('all')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            typeFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          All Facilities
        </button>
        <button
          onClick={() => setTypeFilter('hospital')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            typeFilter === 'hospital'
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Hospitals Only
        </button>
        <button
          onClick={() => setTypeFilter('blood_bank')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            typeFilter === 'blood_bank'
              ? 'bg-red-600 text-white border-red-600'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Blood Banks Only
        </button>
      </div>

      {/* Live Nearby Hospitals Section (when location active) */}
      {userLocation && filteredNearby.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <LocateFixed className="w-4 h-4 text-emerald-600" />
            <span>Nearby Real Hospitals &amp; Centers ({filteredNearby.length})</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredNearby.map((fac) => (
              <div
                key={fac.id}
                className="bg-white border border-emerald-200/80 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900">{fac.name}</h3>
                    <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 shrink-0">
                      {fac.distance_km} km
                    </span>
                  </div>
                  <div className="flex items-start space-x-1.5 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{fac.address || fac.city || 'Verified map coordinates'}</span>
                  </div>
                  {fac.contact_phone && (
                    <div className="flex items-center space-x-2 text-[11px] text-slate-600">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <a href={`tel:${fac.contact_phone}`} className="font-mono hover:underline text-blue-600">
                        {fac.contact_phone}
                      </a>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="capitalize text-[11px] font-semibold text-slate-600">
                    {fac.facility_type.replace('_', ' ')}
                  </span>
                  <a
                    href={buildDirectionsUrl(fac.latitude, fac.longitude, userLocation.latitude, userLocation.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Directions</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Partner Facilities Cards Grid */}
      <div className="space-y-3">
        {userLocation && (
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            HEMO LINK Partner Inventory Network (Sorted by Distance)
          </h2>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFacilities.map((fac) => (
            <div
              key={fac.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900">{fac.name}</h3>
                  <div className="flex items-center gap-1 shrink-0">
                    {fac.distance_km !== null && fac.distance_km !== undefined && (
                      <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {fac.distance_km} km
                      </span>
                    )}
                    {fac.is_verified ? (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>Verified</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        <ShieldAlert className="w-3 h-3 text-amber-600" />
                        <span>Unverified</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 text-xs text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{fac.address}, {fac.city}, {fac.state}</span>
                </div>

                <div className="text-[11px] text-slate-500 space-y-1 pt-1">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{fac.contact_phone}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{fac.contact_email}</span>
                  </div>
                </div>
              </div>

              {/* Inventory Snapshot for this facility */}
              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Available</span>
                  <span className="font-bold text-slate-900">{fac.total_available_units} Units</span>
                </div>
                <div className="p-2 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Near Expiry</span>
                  <span className="font-bold text-amber-700">{fac.near_expiry_units} Units</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
