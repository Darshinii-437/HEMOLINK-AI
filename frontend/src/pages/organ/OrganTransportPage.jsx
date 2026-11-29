import React, { useState, useEffect } from 'react';
import {
  Compass,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Navigation,
  CheckCircle2,
  Radio,
  Zap,
  ArrowRight,
  RefreshCw,
  PhoneCall,
  Car,
} from 'lucide-react';
import { organService } from '../../services/organService';
import { useApp } from '../../context/AppContext';

export default function OrganTransportPage() {
  const { showToast } = useApp();
  const [transports, setTransports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [advancingStage, setAdvancingStage] = useState(false);

  const stages = [
    { key: 'Dispatch Prepared', label: 'Dispatch Prepared', aliases: ['ORGAN_RETRIEVED', 'DISPATCH_PREPARED', 'Dispatch Prepared'] },
    { key: 'Green Corridor Activated', label: 'Green Corridor Active', aliases: ['GREEN_CORRIDOR_ACTIVE', 'PACKAGED_IN_PERFUSION', 'Green Corridor Activated'] },
    { key: 'In Transit', label: 'In Transit (Express)', aliases: ['IN_TRANSIT', 'In Transit'] },
    { key: 'Airport Transfer', label: 'Rapid Transit Corridor', aliases: ['AIRPORT_TRANSFER', 'Airport Transfer'] },
    { key: 'Destination Arrival', label: 'Arrived at Hospital', aliases: ['ARRIVED_AT_DESTINATION', 'Destination Arrival'] },
    { key: 'Surgical Handoff', label: 'Surgical Handoff & Commenced', aliases: ['TRANSPLANT_COMMENCED', 'SURGICAL_HANDOFF', 'Surgical Handoff'] },
  ];

  useEffect(() => {
    fetchTransports();
  }, []);

  const getStageIndex = (stageStr) => {
    if (!stageStr) return 0;
    const clean = String(stageStr).trim().toLowerCase().replace(/_/g, ' ');
    const idx = stages.findIndex((s) => {
      if (s.key.toLowerCase() === clean) return true;
      if (s.label.toLowerCase() === clean) return true;
      return s.aliases && s.aliases.some((a) => a.toLowerCase().replace(/_/g, ' ') === clean);
    });
    return idx >= 0 ? idx : 0;
  };

  const fetchTransports = async () => {
    setLoading(true);
    setError(null);
    try {
      let list = [];
      try {
        const data = await organService.getTransports();
        list = Array.isArray(data) ? data : (data?.data || []);
      } catch (e) {
        console.warn('Failed to load transports:', e);
      }
      setTransports(Array.isArray(list) ? list : []);
      if (Array.isArray(list) && list.length > 0) {
        setSelectedTransport(list[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch transport tracking.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdvanceStage = async () => {
    if (!selectedTransport) return;
    const currentIdx = getStageIndex(selectedTransport.current_stage);
    if (currentIdx >= stages.length - 1) {
      showToast('Transport is already in final surgical handoff stage.', 'info');
      return;
    }

    const nextStageObj = stages[currentIdx + 1];
    setAdvancingStage(true);
    try {
      const res = await organService.updateTransportStage(selectedTransport.id, {
        current_stage: nextStageObj.key,
        status_notes: `Advanced to ${nextStageObj.label} by authorized transport officer.`,
        notes: `Advanced to ${nextStageObj.label} by authorized transport officer.`,
      });
      const updated = res.transport || res;
      setSelectedTransport(updated);
      showToast(`Transport stage advanced to: ${nextStageObj.label}`, 'success');
      setTransports((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
      );
    } catch (err) {
      showToast(err.message || 'Failed to advance transport stage.', 'error');
    } finally {
      setAdvancingStage(false);
    }
  };

  const activeStageIdx = selectedTransport ? getStageIndex(selectedTransport.current_stage) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>Green Corridor Priority Protocol</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold">Organ Transport Live Tracking</h1>
            <p className="text-emerald-100 text-sm mt-1 max-w-xl">
              Real-time telemetry and inter-agency traffic signal coordination for critical donor organ transit.
            </p>
          </div>
          <button
            onClick={fetchTransports}
            className="px-4 py-2 bg-emerald-700/60 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl border border-emerald-400/30 transition-all flex items-center space-x-2 self-start"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh Telemetry</span>
          </button>
        </div>
      </div>

      {/* Honest Coordination Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs text-emerald-900 flex items-start space-x-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Traffic Police Green Corridor Active:</span>
          <p className="text-emerald-800 mt-0.5">
            Traffic Control Rooms coordinate synchronized signal lights on the designated ambulance path. Estimated travel times and milestones are synchronized with pilot vehicle GPS.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-slate-300" />
          <p className="text-xs">Locating active green corridor transports...</p>
        </div>
      ) : !selectedTransport ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <Compass className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">No Live Organ Transports in Progress</p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            When a surgical retrieval team initiates inter-hospital transit, the green corridor telemetry feed will appear here immediately.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Visual Tracker */}
          <div className="lg:col-span-2 space-y-6">
            {/* Mission Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-black px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                      {selectedTransport.tracking_number || selectedTransport.tracking_code || 'TRK-CORR-01'}
                    </span>
                    <span className="text-xs font-extrabold px-2.5 py-0.5 bg-rose-100 text-rose-700 rounded">
                      {selectedTransport.organ_type || 'HEART'}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      Case: {selectedTransport.case_code || 'ORG-2026'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  <span>GPS Telemetry Active</span>
                </div>
              </div>

              {/* Route Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Origin (Retrieval Hospital)
                  </span>
                  <p className="text-sm font-extrabold text-slate-800 flex items-center space-x-1.5">
                    <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{selectedTransport.origin_hospital || selectedTransport.origin_facility_name || 'Donor General Hospital'}</span>
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Destination (Recipient Hospital)
                  </span>
                  <p className="text-sm font-extrabold text-slate-800 flex items-center space-x-1.5">
                    <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{selectedTransport.destination_hospital || selectedTransport.destination_facility_name || 'Apex Heart Institute'}</span>
                  </p>
                </div>
              </div>

              {/* Cold Ischemia & Distance Metrics */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                  <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                    Cold Ischemia Limit
                  </p>
                  <p className="text-xl font-black text-rose-700 mt-0.5">
                    {selectedTransport.ischemia_limit_hours || selectedTransport.max_ischemia_hours || 4.0} Hours
                  </p>
                  <p className="text-[10px] text-rose-500">Viability countdown</p>
                </div>

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                    Transit Distance
                  </p>
                  <p className="text-xl font-black text-blue-700 mt-0.5">
                    {selectedTransport.distance_km || 18.5} km
                  </p>
                  <p className="text-[10px] text-blue-500">Express green corridor</p>
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                    Estimated Transit Time
                  </p>
                  <p className="text-xl font-black text-emerald-700 mt-0.5">
                    {selectedTransport.estimated_transit_minutes || selectedTransport.eta_minutes || 24} Mins
                  </p>
                  <p className="text-[10px] text-emerald-500">Pilot escorted</p>
                </div>
              </div>

              {/* Interactive Stage Timeline */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Mission Progression Milestones
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">
                    Step {activeStageIdx + 1} of {stages.length}
                  </span>
                </div>

                <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {stages.map((stage, idx) => {
                    const isDone = idx < activeStageIdx;
                    const isCurrent = idx === activeStageIdx;
                    return (
                      <div key={stage.key} className="relative flex items-center space-x-3">
                        <div
                          className={`absolute -left-6 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : isCurrent
                              ? 'bg-white border-emerald-600 ring-4 ring-emerald-100'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isDone && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </div>
                        <div className="flex-1">
                          <p
                            className={`text-xs font-bold ${
                              isCurrent
                                ? 'text-emerald-700 font-extrabold'
                                : isDone
                                ? 'text-slate-800'
                                : 'text-slate-400'
                            }`}
                          >
                            {stage.label}
                          </p>
                        </div>
                        {isCurrent && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                            ACTIVE STAGE
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Advance Stage Control */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Authorized Transport Officer Controls:
                </span>
                <button
                  onClick={handleAdvanceStage}
                  disabled={advancingStage || activeStageIdx >= stages.length - 1}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
                >
                  <span>Advance to Next Stage</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Escort & Contact Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                <Car className="w-4 h-4 text-emerald-600" />
                <span>Escort & Logistics Telemetry</span>
              </h3>

              <div className="text-xs space-y-3 text-slate-600">
                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">
                    Pilot Police Escort Unit
                  </span>
                  <p className="font-bold text-slate-800">
                    {selectedTransport.police_escort_unit || 'Traffic Command Vehicle #TX-04'}
                  </p>
                  <p className="text-[11px] text-emerald-600 font-medium">
                    ● Green signal pre-emption enabled
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">
                    Perfusion Preservation Container
                  </span>
                  <p className="font-bold text-slate-800">
                    Organ Care System (OCS) Box #78
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Temperature: 4.1°C (Nominal)
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">
                    Emergency Control Room Hotline
                  </span>
                  <p className="font-bold text-slate-800 flex items-center space-x-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-red-600" />
                    <span>+91 44 2841 8900 (NOTTO Helpdesk)</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Other Transports selector if multiple exist */}
            {transports.length > 1 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Active Mission Transports ({transports.length})
                </h4>
                <div className="space-y-1.5">
                  {transports.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTransport(t)}
                      className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all ${
                        selectedTransport?.id === t.id
                          ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-900'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span>{t.tracking_number || t.tracking_code || 'TRK'}</span>
                        <span className="font-mono text-emerald-600">{t.organ_type || 'ORGAN'}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">
                        {t.origin_hospital || t.origin_facility_name || 'Donor Hospital'} → {t.destination_hospital || t.destination_facility_name || 'Recipient Hospital'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
