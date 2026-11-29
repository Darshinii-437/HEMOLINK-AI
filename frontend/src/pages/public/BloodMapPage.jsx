import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  Info
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';

export default function BloodMapPage() {
  const { t } = useApp();
  const [viewMode, setViewMode] = useState('map'); // 'map' | 'list'
  const [facilities, setFacilities] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'hospital' | 'blood_bank'

  useEffect(() => {
    api.getHospitalNetwork()
      .then((data) => {
        setFacilities(data.facilities || []);
        if (data.facilities?.length > 0) {
          setSelectedFacility(data.facilities[0]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load facility network', err);
        setError('Unable to load network coordinates from backend service.');
        setLoading(false);
      });
  }, []);

  const filteredFacilities = facilities.filter((f) => {
    if (filterType === 'all') return true;
    return f.facility_type === filterType;
  });

  // Calculate dynamic coordinates min/max to normalize coordinates onto interactive map canvas
  const lats = facilities.map((f) => f.latitude).filter(Boolean);
  const lngs = facilities.map((f) => f.longitude).filter(Boolean);
  const minLat = lats.length > 0 ? Math.min(...lats) - 0.03 : 40.67;
  const maxLat = lats.length > 0 ? Math.max(...lats) + 0.03 : 40.82;
  const minLng = lngs.length > 0 ? Math.min(...lngs) - 0.03 : -74.02;
  const maxLng = lngs.length > 0 ? Math.max(...lngs) + 0.03 : -73.93;

  const getCanvasCoords = (lat, lng) => {
    if (!lat || !lng) return { top: '50%', left: '50%' };
    const latSpan = maxLat - minLat || 0.1;
    const lngSpan = maxLng - minLng || 0.1;
    // Map lat/lng to percentage bounds (0 - 100%)
    const yPct = 100 - ((lat - minLat) / latSpan) * 80 - 10;
    const xPct = ((lng - minLng) / lngSpan) * 80 + 10;
    return {
      top: `${Math.max(10, Math.min(85, yPct))}%`,
      left: `${Math.max(10, Math.min(85, xPct))}%`,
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
            <span>Interactive Supply-Demand Heatmap</span>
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

      {/* Filter Tabs & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        
        {/* Facility Type Filter */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Facility:</span>
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              filterType === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Centers ({facilities.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('hospital')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              filterType === 'hospital' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Hospitals ({facilities.filter((f) => f.facility_type === 'hospital').length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('blood_bank')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              filterType === 'blood_bank' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Blood Banks ({facilities.filter((f) => f.facility_type === 'blood_bank').length})
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span>&gt;20 Units (Adequate)</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span>10-20 Units (Moderate)</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse"></span>
            <span>&lt;10 Units (Low / Critical)</span>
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
          <div className="lg:col-span-2 relative bg-slate-900 border border-slate-800 rounded-3xl h-[520px] overflow-hidden shadow-xl">
            
            {/* Grid Pattern Background */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle, #94a3b8 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* City Transit Corridors Vector Graphic */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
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
                <span>Regional Medical Corridor Network</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Click any marker pin to inspect stock & dispatch details</p>
            </div>

            {/* Markers */}
            {filteredFacilities.map((fac) => {
              const pos = getCanvasCoords(fac.latitude, fac.longitude);
              const isSelected = selectedFacility?.id === fac.id;
              const badgeClass = getStockBadgeColor(fac.total_available_units);

              return (
                <div
                  key={fac.id}
                  style={{ top: pos.top, left: pos.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer group"
                  onClick={() => setSelectedFacility(fac)}
                >
                  {/* Pin Circle with Ripple when selected */}
                  <div className="relative">
                    {isSelected && (
                      <span className="absolute -inset-2 rounded-full bg-red-500/40 animate-ping"></span>
                    )}

                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-115 ${
                        isSelected
                          ? 'ring-4 ring-white bg-red-600 text-white'
                          : fac.facility_type === 'blood_bank'
                          ? 'bg-red-700 text-white'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      {fac.facility_type === 'blood_bank' ? (
                        <Droplet className="w-5 h-5 fill-current" />
                      ) : (
                        <Building2 className="w-5 h-5" />
                      )}
                    </div>

                    {/* Quantity Pill Tag */}
                    <span
                      className={`absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold shadow-md ${badgeClass}`}
                    >
                      {fac.total_available_units}
                    </span>
                  </div>

                  {/* Marker Tooltip Label */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-slate-950/95 border border-slate-700 text-white text-[11px] font-semibold py-1 px-2.5 rounded-md whitespace-nowrap shadow-xl pointer-events-none z-30">
                    {fac.name} ({fac.total_available_units} units)
                  </div>
                </div>
              );
            })}

          </div>

          {/* Selected Facility Detail Card (Side Drawer) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-6">
            {selectedFacility ? (
              <div className="space-y-5">
                
                {/* Header */}
                <div className="space-y-1 pb-4 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                      {selectedFacility.facility_type === 'blood_bank' ? '🩸 Regional Blood Bank' : '🏥 Accredited Hospital'}
                    </span>
                    {selectedFacility.is_verified && (
                      <span className="flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug">
                    {selectedFacility.name}
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center space-x-1 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selectedFacility.address}, {selectedFacility.city}</span>
                  </p>
                </div>

                {/* Stock Stats */}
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

                {/* Near Expiry & Low Stock Warning */}
                {selectedFacility.near_expiry_units > 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p>
                      <strong>Near-Expiry Warning:</strong> {selectedFacility.near_expiry_units} units expire within 7 days.
                    </p>
                  </div>
                )}

                {/* Contact phone */}
                <div className="p-3.5 bg-slate-50 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Emergency Dispatch</span>
                    <p className="font-mono font-bold text-slate-800">{selectedFacility.contact_phone || '+1-555-0100'}</p>
                  </div>
                  <a
                    href={`tel:${selectedFacility.contact_phone || '+1-555-0100'}`}
                    className="p-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                    title="Direct Call"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                </div>

                {/* Quick Actions */}
                <div className="space-y-2 pt-2">
                  <Link
                    to={`/emergency-request?facility_id=${selectedFacility.id}`}
                    className="w-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-colors shadow-xs"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Request Emergency Supply</span>
                  </Link>

                  <Link
                    to={`/find-blood?city=${encodeURIComponent(selectedFacility.city)}`}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-1.5 transition-colors"
                  >
                    <span>View All Batches at this Center</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

              </div>
            ) : (
              <div className="py-20 text-center text-slate-400 text-xs">
                Select a facility marker on the map to inspect live availability.
              </div>
            )}
          </div>

        </div>
      )}

      {/* Accessible List View */}
      {!loading && !error && viewMode === 'list' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Facility Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">City / Address</th>
                  <th className="py-3 px-4">Available Units</th>
                  <th className="py-3 px-4">Reserved</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4 text-right">Emergency Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFacilities.map((fac) => (
                  <tr key={fac.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{fac.name}</div>
                      {fac.is_verified && (
                        <span className="text-[10px] text-emerald-600 font-semibold flex items-center space-x-1 mt-0.5">
                          <ShieldCheck className="w-3 h-3" />
                          <span>NABH / SBTC Verified</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-600">
                      {fac.facility_type.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{fac.city}</div>
                      <div className="text-[10px] text-slate-400">{fac.address}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`font-mono font-bold px-2 py-0.5 rounded text-xs ${
                        fac.total_available_units > 20
                          ? 'bg-emerald-100 text-emerald-800'
                          : fac.total_available_units > 10
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {fac.total_available_units} units
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {fac.total_reserved_units || 0}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      <a href={`tel:${fac.contact_phone}`} className="hover:underline text-blue-600">
                        {fac.contact_phone}
                      </a>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/emergency-request?facility_id=${fac.id}`}
                        className="inline-block bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Request Blood
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
