import React, { useState, useEffect } from 'react';
import {
  Radio,
  Users,
  ShieldCheck,
  Zap,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Award,
  Navigation,
} from 'lucide-react';
import { donorService } from '../../services/donorService';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

export default function DonorEmergencyNetworkPage() {
  const { showToast } = useApp();
  const [metrics, setMetrics] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [donorRadiusKm, setDonorRadiusKm] = useState(25);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [transportMode, setTransportMode] = useState(
    () => localStorage.getItem('hemolink_responder_transport') || 'BIKE'
  );

  useEffect(() => {
    fetchNetworkMetrics();
  }, []);

  const fetchNetworkMetrics = async () => {
    setLoading(true);
    try {
      const [netData, profData, hospNet] = await Promise.all([
        donorService.getNetworkMetrics().catch(() => null),
        donorService.getProfile().catch(() => null),
        api.getHospitalNetwork().catch(() => ({ facilities: [] })),
      ]);
      setMetrics(netData);
      const prof = profData?.profile || profData;
      if (prof) {
        setEnrolled(prof.volunteer_network_joined ?? true);
        setDonorRadiusKm(prof.preferred_radius_km || 25);
      }
      setFacilities(hospNet?.facilities || []);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEnrollment = async () => {
    const nextState = !enrolled;
    setToggling(true);
    try {
      await donorService.updateProfile({ volunteer_network_joined: nextState });
      setEnrolled(nextState);
      showToast(
        nextState
          ? 'Enrolled into Rapid-Response Emergency Volunteer Network!'
          : 'Opted out of emergency dispatch network.',
        nextState ? 'success' : 'info'
      );
      const netData = await donorService.getNetworkMetrics().catch(() => null);
      if (netData) setMetrics(netData);
    } catch (err) {
      showToast(err.message || 'Failed to update enrollment.', 'error');
    } finally {
      setToggling(false);
    }
  };

  const handleSelectTransport = (mode) => {
    setTransportMode(mode.id);
    localStorage.setItem('hemolink_responder_transport', mode.id);
    showToast(`Preferred responder transport updated to ${mode.label}.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div className="flex items-center space-x-2 text-purple-200 text-xs font-semibold uppercase tracking-wider mb-1">
          <Zap className="w-4 h-4 text-amber-400" />
          <span>Rapid Response Network</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold">Emergency Volunteer Network</h1>
        <p className="text-purple-100 text-sm mt-1 max-w-xl">
          An elite network of registered fast-responders mobilized for mass-casualty incidents, critical obstetric emergencies, and rare-blood group crises.
        </p>
      </div>

      {/* Network Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Enrolled Volunteers</span>
            <Users className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {loading ? '...' : (metrics?.total_enrolled_volunteers ?? 0)}
          </div>
          <span className="text-[10px] text-emerald-600 font-medium">
            ● {metrics?.active_on_call_volunteers ?? 0} active on standby
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Avg Response Time</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {metrics?.average_response_time_minutes ?? 18}m
          </div>
          <span className="text-[10px] text-slate-400">From alert to hospital arrival</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Your Coverage Radius</span>
            <MapPin className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {donorRadiusKm} km
          </div>
          <span className="text-[10px] text-slate-400">Integrated GIS radius</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Connected Facilities</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {facilities.length}
          </div>
          <span className="text-[10px] text-purple-600 font-medium">Live dispatch nodes</span>
        </div>
      </div>

      {/* Interactive Volunteer Responder GIS Map */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Navigation className="w-4 h-4 text-purple-600" />
              <span>Regional Volunteer Responder Coverage Map</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live GIS positioning of participating trauma hospitals & blood banks within your {donorRadiusKm} km alert zone.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-bold">
            {facilities.filter((f) => f.is_verified).length} Verified Dispatch Nodes
          </span>
        </div>

        <div className="relative bg-slate-900 rounded-xl overflow-hidden border border-slate-800 h-64">
          <svg viewBox="0 0 600 240" className="w-full h-full">
            <defs>
              <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="600" height="240" fill="url(#grid)" />
            {/* Donor Coverage Radius Circle */}
            <circle
              cx="300"
              cy="120"
              r={Math.min(105, Math.max(35, donorRadiusKm * 2))}
              fill="rgba(168,85,247,0.12)"
              stroke="rgba(192,132,252,0.55)"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <circle cx="300" cy="120" r="6" fill="#a855f7" stroke="#fff" strokeWidth="2" />
            <text x="300" y="138" textAnchor="middle" fill="#e9d5ff" fontSize="9" fontWeight="bold">
              Your Zone ({donorRadiusKm} km)
            </text>

            {/* Facility Markers */}
            {facilities.map((fac, idx) => {
              const lat = fac.latitude ?? 40.72 + idx * 0.015;
              const lon = fac.longitude ?? -73.98 + idx * 0.015;
              const x = Math.min(560, Math.max(40, 300 + (lon + 73.98) * 1800));
              const y = Math.min(210, Math.max(30, 120 - (lat - 40.73) * 1400));
              const isHospital = fac.facility_type === 'hospital';
              return (
                <g key={fac.id}>
                  <line
                    x1="300"
                    y1="120"
                    x2={x}
                    y2={y}
                    stroke="rgba(148,163,184,0.25)"
                    strokeWidth="1"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="6"
                    fill={isHospital ? '#3b82f6' : '#ef4444'}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text x={x} y={y - 10} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="600">
                    {fac.name.split(' ').slice(0, 2).join(' ')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Volunteer Enrollment Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-purple-600" />
              <span>Your Fast-Responder Enrollment</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Volunteer to receive urgent callouts when emergency trauma teams broadcast Code-Red blood requisitions.
            </p>
          </div>

          <button
            onClick={handleToggleEnrollment}
            disabled={toggling}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all flex items-center space-x-2 disabled:opacity-50 ${
              enrolled
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{enrolled ? 'Enrolled as Fast Responder' : 'Enroll in Emergency Network'}</span>
          </button>
        </div>

        {enrolled && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Mode of Transport
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'BIKE', label: 'Two-Wheeler (Fast)' },
                  { id: 'CAR', label: 'Four-Wheeler' },
                  { id: 'METRO', label: 'Public Transit' },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleSelectTransport(mode)}
                    className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${
                      transportMode === mode.id
                        ? 'bg-purple-50 border-purple-500 text-purple-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-xl space-y-1">
              <div className="flex items-center space-x-1.5 text-purple-900 font-bold text-xs">
                <Award className="w-4 h-4 text-purple-600" />
                <span>Hemo Link Fast-Responder Badge Active</span>
              </div>
              <p className="text-[11px] text-purple-800">
                You will receive priority SMS alerts when hospitals within your preferred radius trigger emergency donor callouts.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Code-Red Protocol Guidelines */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span>Code-Red Emergency Protocol for Responders</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
            <span className="font-bold text-slate-800">1. Instant Alert Dispatch</span>
            <p className="text-slate-500">
              Check SMS or mobile notification. Review hospital location, blood group, and required arrival window.
            </p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
            <span className="font-bold text-slate-800">2. Confirm Arrival ETA</span>
            <p className="text-slate-500">
              Tap "I Can Donate" and input your estimated travel time so clinical staff can prep the donation bay.
            </p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
            <span className="font-bold text-slate-800">3. Priority Reception</span>
            <p className="text-slate-500">
              Present your Hemo Link Donor Pass at the blood bank reception for zero-queue fast-track screening.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
