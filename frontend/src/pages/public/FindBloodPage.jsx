import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  Droplet,
  Phone,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Filter,
  RefreshCw,
  MapPin,
  LocateFixed,
  Navigation,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { formatShortDate } from '../../utils/formatters';
import { requestCurrentPosition, haversineKm, buildDirectionsUrl } from '../../utils/geolocation';

export default function FindBloodPage() {
  const { t } = useApp();
  const [searchParams] = useSearchParams();

  const [bloodGroup, setBloodGroup] = useState(searchParams.get('blood_group') || '');
  const [component, setComponent] = useState(searchParams.get('component') || '');
  const [facilityType, setFacilityType] = useState(searchParams.get('facility_type') || '');
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || '');

  const [results, setResults] = useState([]);
  const [facilityMetaMap, setFacilityMetaMap] = useState({});
  const [userLocation, setUserLocation] = useState(null);
  const [nearbyCount, setNearbyCount] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
  const components = ['RBC', 'Platelets', 'Plasma', 'Whole Blood'];

  const fetchBloodInventory = useCallback(() => {
    setLoading(true);
    setError(null);

    const params = { exclude_expired: true };
    if (bloodGroup) params.blood_group = bloodGroup;
    if (component) params.component = component;
    if (facilityType) params.facility_type = facilityType;

    Promise.all([
      api.searchBlood(params),
      api.getHospitalNetwork().catch(() => null),
    ])
      .then(([data, networkData]) => {
        const metaMap = {};
        (networkData?.facilities || []).forEach((fac) => {
          metaMap[fac.id] = fac;
        });
        setFacilityMetaMap(metaMap);

        let filtered = data;
        if (cityFilter.trim()) {
          filtered = data.filter(
            (item) =>
              item.facility_name?.toLowerCase().includes(cityFilter.toLowerCase()) ||
              item.facility_city?.toLowerCase().includes(cityFilter.toLowerCase())
          );
        }

        if (userLocation) {
          filtered = [...filtered].sort((a, b) => {
            const facA = metaMap[a.facility_id];
            const facB = metaMap[b.facility_id];
            const distA = facA ? (haversineKm(userLocation.latitude, userLocation.longitude, facA.latitude, facA.longitude) ?? 999999) : 999999;
            const distB = facB ? (haversineKm(userLocation.latitude, userLocation.longitude, facB.latitude, facB.longitude) ?? 999999) : 999999;
            return distA - distB;
          });
        }

        setResults(filtered);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to query blood inventory', err);
        setError(err.message || 'Unable to retrieve real-time inventory from network.');
        setLoading(false);
      });
  }, [bloodGroup, component, facilityType, cityFilter, userLocation]);

  useEffect(() => {
    fetchBloodInventory();
  }, [bloodGroup, component, facilityType]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const pos = await requestCurrentPosition();
      const nearby = await api.getNearbyHospitals(pos.latitude, pos.longitude, 10);
      setUserLocation({
        latitude: pos.latitude,
        longitude: pos.longitude,
        display_name: nearby.current_location?.display_name || `${pos.latitude.toFixed(4)}, ${pos.longitude.toFixed(4)}`,
      });
      setNearbyCount(nearby.nearby_count ?? 0);

      // Resort existing results by nearest facility distance immediately
      setResults((prev) =>
        [...prev].sort((a, b) => {
          const facA = facilityMetaMap[a.facility_id];
          const facB = facilityMetaMap[b.facility_id];
          const distA = facA ? (haversineKm(pos.latitude, pos.longitude, facA.latitude, facA.longitude) ?? 999999) : 999999;
          const distB = facB ? (haversineKm(pos.latitude, pos.longitude, facB.latitude, facB.longitude) ?? 999999) : 999999;
          return distA - distB;
        })
      );
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setLocating(false);
    }
  };

  const handleApplyFilter = (e) => {
    e.preventDefault();
    fetchBloodInventory();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-red-100 text-red-700 border border-red-200">
            <Droplet className="w-3 h-3 fill-current" />
            <span>Real-Time Regional Inventory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('find_title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-3xl">
            {t('find_subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-all"
          >
            {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
            <span>{locating ? 'Detecting Location...' : 'Sort by My Location'}</span>
          </button>

          <Link
            to={
              userLocation
                ? `/blood-map?lat=${userLocation.latitude}&lng=${userLocation.longitude}`
                : '/blood-map?locate=1'
            }
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
          >
            <span>Live Nearby Hospitals</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {userLocation && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <LocateFixed className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Current Location:</strong> {userLocation.display_name} — stock sorted nearest-first
              {nearbyCount !== null ? ` (${nearbyCount} real nearby hospitals detected within 10 km)` : ''}.
            </span>
          </div>
          <Link
            to={`/blood-map?lat=${userLocation.latitude}&lng=${userLocation.longitude}`}
            className="font-bold text-emerald-800 underline hover:text-emerald-950"
          >
            View {nearbyCount ?? ''} Nearby Hospitals on Map →
          </Link>
        </div>
      )}

      {locationError && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{locationError}</span>
        </div>
      )}

      {/* Clinical Disclaimer Callout */}
      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Clinical Advisory:</strong> Stock quantities displayed reflect active verified units registered by participating blood banks and hospital depots. In acute medical trauma or surgical emergencies, please{' '}
          <Link to="/emergency-request" className="text-red-700 underline font-bold hover:text-red-800">
            file an immediate Emergency Requisition
          </Link>{' '}
          rather than relying solely on manual telephone verification.
        </div>
      </div>

      {/* Filter Controls Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">

        {/* Blood Group Quick Chips */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Filter by Blood Group
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBloodGroup('')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                bloodGroup === ''
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Groups
            </button>
            {bloodGroups.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setBloodGroup(bg === bloodGroup ? '' : bg)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  bloodGroup === bg
                    ? 'bg-red-600 text-white shadow-xs ring-2 ring-red-500/30'
                    : 'bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-700'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {/* Dropdown Filters & City Input */}
        <form onSubmit={handleApplyFilter} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Component
            </label>
            <select
              value={component}
              onChange={(e) => setComponent(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="">All Components</option>
              {components.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Facility Type
            </label>
            <select
              value={facilityType}
              onChange={(e) => setFacilityType(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="">All Facility Types</option>
              <option value="hospital">Hospitals</option>
              <option value="blood_bank">Regional Blood Banks</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Filter by Location
            </label>
            <input
              type="text"
              placeholder="Search by facility or city..."
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div className="flex items-end space-x-2">
            <button
              type="submit"
              className="flex-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 px-4 rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter Results</span>
            </button>
            <button
              type="button"
              onClick={fetchBloodInventory}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
              title="Refresh search"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </form>

      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong>{results.length}</strong> matching verified inventory batches
        </span>
        <span className="flex items-center space-x-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
          <span>Verified Non-Expired Units Only</span>
        </span>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-3">
          <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500">Searching regional network inventory...</p>
        </div>
      )}

      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-xs font-semibold text-red-800">{error}</p>
          <button
            type="button"
            onClick={fetchBloodInventory}
            className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-500 transition-colors"
          >
            Retry Search
          </button>
        </div>
      )}

      {/* Results Grid */}
      {!loading && !error && results.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((item) => {
            const facMeta = facilityMetaMap[item.facility_id];
            const distKm = userLocation && facMeta
              ? haversineKm(userLocation.latitude, userLocation.longitude, facMeta.latitude, facMeta.longitude)
              : null;
            const contactPhone = facMeta?.contact_phone || '+1-555-0100';

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">

                  {/* Top Badges */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-mono font-extrabold text-sm shadow-xs">
                        {item.blood_group}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">
                        {item.component}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {distKm !== null && (
                        <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          {distKm} km
                        </span>
                      )}
                      {item.verification_status === 'verified' && (
                        <span className="flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Facility Info */}
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                      <span>{item.facility_name || 'Participating Center'}</span>
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center space-x-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.facility_city || 'Metro City'}</span>
                      <span className="text-slate-300">•</span>
                      <span className="capitalize">{item.facility_type?.replace('_', ' ') || 'Facility'}</span>
                    </p>
                  </div>

                  {/* Stock Stats */}
                  <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Available Units</span>
                      <p className={`text-base font-extrabold font-mono ${
                        item.available_units > 10
                          ? 'text-emerald-600'
                          : item.available_units > 3
                          ? 'text-amber-600'
                          : 'text-red-600'
                      }`}>
                        {item.available_units} units
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Expiry Date</span>
                      <p className="text-xs font-semibold text-slate-700 flex items-center space-x-1 mt-1 font-mono">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{formatShortDate(item.expiry_date)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Batch tag */}
                  <p className="text-[10px] text-slate-400 font-mono">
                    Batch: {item.batch_number || 'BATCH-SYS'}
                  </p>

                </div>

                {/* Action Buttons */}
                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <Link
                    to={`/emergency-request?blood_group=${encodeURIComponent(item.blood_group)}&component=${encodeURIComponent(item.component)}&facility_id=${item.facility_id}`}
                    className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold py-2 px-3 rounded-lg flex items-center justify-center space-x-1 transition-colors text-center"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Request Units</span>
                  </Link>

                  {facMeta?.latitude && facMeta?.longitude ? (
                    <a
                      href={buildDirectionsUrl(
                        facMeta.latitude,
                        facMeta.longitude,
                        userLocation?.latitude ?? null,
                        userLocation?.longitude ?? null
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold py-2 px-3 rounded-lg flex items-center justify-center space-x-1 transition-colors text-center"
                    >
                      <Navigation className="w-3.5 h-3.5 text-blue-600" />
                      <span>Directions</span>
                    </a>
                  ) : (
                    <a
                      href={`tel:${contactPhone}`}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold py-2 px-3 rounded-lg flex items-center justify-center space-x-1 transition-colors text-center"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>Call Center</span>
                    </a>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && results.length === 0 && (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">No Eligible Units Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No matching verified inventory found for your current filter criteria. Try selecting "All Blood Groups" or submit an emergency hospital requisition to activate regional donor callouts.
            </p>
          </div>
          <div className="flex justify-center space-x-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setBloodGroup('');
                setComponent('');
                setFacilityType('');
                setCityFilter('');
              }}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors"
            >
              Reset Filters
            </button>
            <Link
              to="/emergency-request"
              className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-500 transition-colors"
            >
              File Emergency Request
            </Link>
          </div>
        </div>
      )}

    </div>
  );
}
