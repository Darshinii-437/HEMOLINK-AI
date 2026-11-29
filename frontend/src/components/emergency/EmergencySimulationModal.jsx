import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Play,
  CheckCircle2,
  AlertTriangle,
  HeartPulse,
  Clock,
  Truck,
  ShieldCheck,
  Thermometer,
  QrCode,
  Printer,
  ExternalLink,
  X,
  ChevronRight,
  RefreshCw,
  FileText,
  Building2,
  Sparkles,
  ArrowRight,
  Check
} from 'lucide-react';
import { api } from '../../services/api';

const SCENARIOS = [
  {
    id: 'trauma_code_red',
    title: 'Code Red Trauma Patient',
    badge: 'Critical Acuity',
    badgeColor: 'bg-red-500 text-white',
    hospital_id: 1,
    hospital_name: 'Metro General Hospital',
    blood_group: 'O-',
    component: 'RBC',
    units_required: 2,
    urgency: 'Critical',
    patient_id_anon: 'TRAUMA-911-CRIT',
    description: 'Level 1 Trauma victim requiring immediate uncrossmatched emergency O- RBC transfusion.'
  },
  {
    id: 'rare_group_pediatric',
    title: 'Pediatric Rare Group Emergency',
    badge: 'Urgent',
    badgeColor: 'bg-amber-500 text-white',
    hospital_id: 2,
    hospital_name: 'St. Jude Trauma Care',
    blood_group: 'B-',
    component: 'RBC',
    units_required: 2,
    urgency: 'Critical',
    patient_id_anon: 'PED-SURG-404',
    description: 'Emergency pediatric surgery requiring compatible Rh-negative donor RBCs.'
  },
  {
    id: 'surgical_crisis',
    title: 'Cardiovascular Surgery Crisis',
    badge: 'Urgent',
    badgeColor: 'bg-blue-500 text-white',
    hospital_id: 3,
    hospital_name: 'Apex Heart Specialty Institute',
    blood_group: 'A+',
    component: 'RBC',
    units_required: 3,
    urgency: 'Urgent',
    patient_id_anon: 'CV-BYPASS-88',
    description: 'Intraoperative massive hemorrhage requiring rapid blood bank depot replenishment.'
  }
];

const SIMULATION_STAGES = [
  {
    step: 1,
    key: 'broadcast',
    name: 'Emergency Broadcast',
    icon: AlertTriangle,
    color: 'text-red-500 bg-red-50 border-red-200',
    description: 'Emergency requisition broadcasted and logged in SQLite database.'
  },
  {
    step: 2,
    key: 'compatibility',
    name: 'Compatibility Screening',
    icon: HeartPulse,
    color: 'text-purple-500 bg-purple-50 border-purple-200',
    description: 'ABO/Rh antigen screening validates recipient antibodies.'
  },
  {
    step: 3,
    key: 'ai_scoring',
    name: 'AI Multi-Factor Match',
    icon: Sparkles,
    color: 'text-indigo-500 bg-indigo-50 border-indigo-200',
    description: 'Haversine distance, stock levels, and expiry buffer scored.'
  },
  {
    step: 4,
    key: 'reservation',
    name: 'Cold-Chain Lock',
    icon: ShieldCheck,
    color: 'text-amber-500 bg-amber-50 border-amber-200',
    description: 'Inventory units securely locked & reserved from verified depot.'
  },
  {
    step: 5,
    key: 'transit',
    name: 'Express Transit',
    icon: Truck,
    color: 'text-cyan-500 bg-cyan-50 border-cyan-200',
    description: 'Cold-chain telemetry monitored (4.2°C temperature sensor verified).'
  },
  {
    step: 6,
    key: 'fulfilled',
    name: 'Hospital Handover',
    icon: CheckCircle2,
    color: 'text-emerald-500 bg-emerald-50 border-emerald-200',
    description: 'Delivery verified, patient transfusion initiated, audit trail completed.'
  }
];

export default function EmergencySimulationModal({ isOpen, onClose, trackBasePath = '/emergency/track' }) {
  const navigate = useNavigate();

  const [selectedScenario, setSelectedScenario] = useState(SCENARIOS[0]);
  const [executionMode, setExecutionMode] = useState('animated'); // 'animated' | 'instant'
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0); // 0 = idle, 1..6
  const [simulationResult, setSimulationResult] = useState(null);
  const [error, setError] = useState(null);
  const [transitProgress, setTransitProgress] = useState(0);

  const timersRef = useRef([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  if (!isOpen) return null;

  const handleStartSimulation = async () => {
    setError(null);
    setIsRunning(true);
    setCurrentStep(1);
    setTransitProgress(0);
    clearAllTimers();

    try {
      // Execute backend simulation call
      const simData = {
        hospital_id: selectedScenario.hospital_id,
        blood_group: selectedScenario.blood_group,
        component: selectedScenario.component,
        units_required: selectedScenario.units_required,
        urgency: selectedScenario.urgency,
        patient_id_anon: selectedScenario.patient_id_anon,
        auto_fulfill: true
      };

      const result = await api.simulateEmergency(simData);
      setSimulationResult(result);

      if (executionMode === 'instant') {
        setCurrentStep(6);
        setTransitProgress(100);
        setIsRunning(false);
      } else {
        // Step-by-step progressive animation
        const stepDelay = 1200;

        const t2 = setTimeout(() => setCurrentStep(2), stepDelay * 1);
        const t3 = setTimeout(() => setCurrentStep(3), stepDelay * 2);
        const t4 = setTimeout(() => setCurrentStep(4), stepDelay * 3);
        const t5 = setTimeout(() => {
          setCurrentStep(5);
          // Animate transit bar
          let p = 0;
          const interval = setInterval(() => {
            p += 25;
            setTransitProgress(p);
            if (p >= 100) clearInterval(interval);
          }, 200);
        }, stepDelay * 4);

        const t6 = setTimeout(() => {
          setCurrentStep(6);
          setIsRunning(false);
        }, stepDelay * 5.5);

        timersRef.current = [t2, t3, t4, t5, t6];
      }
    } catch (err) {
      setError(err.message || 'Failed to complete emergency simulation.');
      setIsRunning(false);
      setCurrentStep(0);
    }
  };

  const handleReset = () => {
    clearAllTimers();
    setIsRunning(false);
    setCurrentStep(0);
    setSimulationResult(null);
    setError(null);
    setTransitProgress(0);
  };

  const handleViewTracker = (code) => {
    onClose();
    navigate(`${trackBasePath}/${code}`);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-red-600/90 flex items-center justify-center text-white shadow-lg shadow-red-900/40">
              <Zap className="w-5 h-5 fill-current animate-pulse text-amber-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold tracking-tight">
                  Automated End-to-End Emergency Simulation
                </h2>
                <span className="text-[10px] bg-red-950 text-red-300 border border-red-800 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">
                  HEMO LINK AI Engine
                </span>
              </div>
              <p className="text-xs text-slate-400">
                1-Click demonstration of the entire life-saving decision pipeline.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Scenario Selector & Controls (Only when idle or done) */}
          {!isRunning && !simulationResult && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                  Select Emergency Scenario:
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {SCENARIOS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedScenario(sc)}
                      className={`text-left p-3.5 rounded-xl border transition-all relative ${
                        selectedScenario.id === sc.id
                          ? 'border-red-500 bg-red-50/50 ring-2 ring-red-500/20 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${sc.badgeColor}`}>
                          {sc.badge}
                        </span>
                        <span className="font-mono font-bold text-xs text-red-600 bg-red-100/60 px-1.5 py-0.5 rounded">
                          {sc.blood_group} {sc.component}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 leading-tight">
                        {sc.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {sc.description}
                      </p>
                      <div className="mt-2 text-[10px] text-slate-400 flex items-center space-x-1 border-t border-slate-100 pt-1.5">
                        <Building2 className="w-3 h-3 text-slate-400" />
                        <span className="truncate">{sc.hospital_name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode Toggle & Trigger Button */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <div className="flex items-center space-x-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Playback Mode:</span>
                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                    <button
                      type="button"
                      onClick={() => setExecutionMode('animated')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                        executionMode === 'animated'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🎬 Animated Stepper
                    </button>
                    <button
                      type="button"
                      onClick={() => setExecutionMode('instant')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                        executionMode === 'instant'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ⚡ Instant
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartSimulation}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-md shadow-red-900/30 transition-all hover:shadow-lg active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Launch Emergency Simulation</span>
                </button>
              </div>
            </div>
          )}

          {/* Stepper Progress Bar & Visual Tracker */}
          {(isRunning || simulationResult) && (
            <div className="space-y-6">
              
              {/* Stages Visual Progression */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3 text-xs font-bold text-slate-700">
                  <span className="flex items-center space-x-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Real-Time Autonomous Pipeline Stages</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Phase {currentStep} of 6
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {SIMULATION_STAGES.map((st) => {
                    const Icon = st.icon;
                    const isDone = currentStep > st.step;
                    const isActive = currentStep === st.step;
                    const isPending = currentStep < st.step;

                    return (
                      <div
                        key={st.step}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          isActive
                            ? 'border-red-500 bg-red-50 shadow-sm ring-2 ring-red-500/20'
                            : isDone
                            ? 'border-emerald-200 bg-emerald-50/60'
                            : 'border-slate-200 bg-white opacity-60'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 mx-auto rounded-lg flex items-center justify-center text-xs font-bold mb-1.5 ${
                            isActive
                              ? 'bg-red-600 text-white animate-bounce'
                              : isDone
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                        </div>
                        <p className="text-[11px] font-bold text-slate-900 leading-tight">
                          {st.name}
                        </p>
                        <span className="text-[9px] text-slate-400 block mt-0.5">
                          {isActive ? 'Processing...' : isDone ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Transit Cold-Chain Radar Simulation (Step 5/6) */}
              {currentStep >= 5 && simulationResult?.matched_source && (
                <div className="bg-slate-900 text-white rounded-xl p-4 space-y-3 shadow-md">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <Truck className="w-4 h-4 text-cyan-400 animate-pulse" />
                      <span className="font-bold text-cyan-300">
                        Cold-Chain Dispatch Telemetry En Route
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-[11px] font-mono bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                      <Thermometer className="w-3.5 h-3.5 text-emerald-400" />
                      <span>4.2°C (Cold-Chain Verified)</span>
                    </div>
                  </div>

                  {/* Route Progress bar */}
                  <div className="relative pt-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>{simulationResult.matched_source.name}</span>
                      <span className="text-cyan-400 font-mono font-bold">
                        {simulationResult.matched_source.distance_km} km / ETA ~{simulationResult.matched_source.eta_minutes} mins
                      </span>
                      <span>{simulationResult.requesting_hospital.name}</span>
                    </div>
                    <div className="overflow-hidden h-2 text-xs flex rounded-full bg-slate-800 border border-slate-700">
                      <div
                        style={{ width: `${currentStep === 6 ? 100 : transitProgress}%` }}
                        className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-cyan-400 transition-all duration-300"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Finished Results & Manifest Card */}
              {simulationResult && currentStep === 6 && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  
                  {/* Success Alert Banner */}
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800">
                    <div className="flex items-center space-x-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <span className="font-bold text-sm block text-emerald-950">
                          Emergency Requisition {simulationResult.request_code} Fulfilled
                        </span>
                        <span>
                          {simulationResult.units_fulfilled} unit(s) of {simulationResult.blood_group} {simulationResult.component} delivered to {simulationResult.requesting_hospital.name}.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleViewTracker(simulationResult.request_code)}
                      className="inline-flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors shrink-0"
                    >
                      <span>Open Live Tracker</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Detailed Manifest / Coordination Slip */}
                  <div className="border border-slate-200 rounded-xl bg-white shadow-xs overflow-hidden">
                    <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                        <FileText className="w-3.5 h-3.5 text-slate-600" />
                        <span>Transfusion Dispatch & Verification Manifest</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 font-bold">
                        {simulationResult.dispatch_slip?.slip_number || 'DSP-49201'}
                      </span>
                    </div>

                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Requesting Hospital</p>
                        <p className="font-bold text-slate-900 mt-0.5">{simulationResult.requesting_hospital.name}</p>
                        <p className="text-slate-500 text-[11px]">{simulationResult.requesting_hospital.address}</p>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Allocated Source Facility</p>
                        <p className="font-bold text-slate-900 mt-0.5">{simulationResult.matched_source?.name}</p>
                        <p className="text-slate-500 text-[11px]">{simulationResult.matched_source?.address}</p>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Locked Inventory Batch</p>
                        <p className="font-mono font-bold text-slate-900 mt-0.5">
                          {simulationResult.inventory_batch?.batch_number || 'BATCH-O-01'}
                        </p>
                        <p className="text-slate-500 text-[11px]">
                          Expiry: {simulationResult.inventory_batch?.expiry_date}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Verification & Cold Chain</p>
                        <p className="font-mono font-bold text-emerald-700 mt-0.5">
                          {simulationResult.dispatch_slip?.security_seal_hash}
                        </p>
                        <p className="text-slate-500 text-[11px]">
                          Courier: {simulationResult.dispatch_slip?.courier_callsign}
                        </p>
                      </div>
                    </div>

                    {/* Compatibility & Audit Trail details */}
                    <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-slate-700">Compatibility Note: </span>
                        <span className="text-slate-600">{simulationResult.compatibility.explanation}</span>
                      </div>
                      <div className="shrink-0 flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium flex items-center space-x-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Slip</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleReset}
                          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>New Simulation</span>
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>SQLite Database Integrity Verified (Zero negative stock rule enforced).</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-700 font-semibold transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
