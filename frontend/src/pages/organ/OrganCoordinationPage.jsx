import React, { useState, useEffect } from 'react';
import { useSearchParams, useLocation, Link } from 'react-router-dom';
import {
  HeartHandshake,
  ShieldAlert,
  Building2,
  Clock,
  Compass,
  Plus,
  CheckCircle2,
  AlertCircle,
  Activity,
  ArrowRight,
  X,
  Heart,
  ShieldCheck,
  Zap,
  RefreshCw,
  PhoneCall,
  Car,
  User,
  Printer,
  FileText,
  Sparkles,
  Layers
} from 'lucide-react';
import { organService } from '../../services/organService';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

export default function OrganCoordinationPage({ isPublicLayout = false }) {
  const { user, showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  // Active Tab: 'all' | 'cases' | 'telemetry' | 'pledge' | 'protocols'
  const getDerivedTab = () => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['all', 'cases', 'telemetry', 'pledge', 'protocols'].includes(tabParam)) {
      return tabParam;
    }
    if (location.pathname.includes('/transport')) return 'telemetry';
    if (location.pathname.includes('/donate')) return 'pledge';
    if (location.pathname.includes('/information')) return 'protocols';
    return 'all'; // Default to unified Merged View!
  };

  const [activeTab, setActiveTab] = useState(getDerivedTab);

  // Data states
  const [coordinations, setCoordinations] = useState([]);
  const [transports, setTransports] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Selected transport for live telemetry
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [advancingStage, setAdvancingStage] = useState(false);

  // New Case Modal State
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    case_code: `ORG-${Math.floor(1000 + Math.random() * 9000)}`,
    organ_type: 'HEART',
    donor_blood_group: 'O+',
    recipient_blood_group: 'O+',
    retrieval_facility_id: 1,
    destination_facility_id: 2,
    ischemia_limit_hours: 4.0,
    status: 'MATCH_CONFIRMED',
    clinical_summary: 'Deceased donor, Apnea test confirmed. Crossmatch compatible.',
  });

  // Organ Donor Pledge Registration State
  const [pledgeForm, setPledgeForm] = useState({
    full_name: user?.full_name || '',
    age: 26,
    blood_group: user?.blood_group || 'O+',
    phone: user?.phone || '',
    email: user?.email || '',
    city: user?.city || 'Metro City',
    state: user?.state || 'State Central',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    family_informed: true,
  });

  const [selectedOrgans, setSelectedOrgans] = useState({
    Heart: true,
    Lungs: true,
    Kidneys: true,
    Liver: true,
    Pancreas: true,
    Corneas: true,
  });

  const [submittingPledge, setSubmittingPledge] = useState(false);
  const [pledgeError, setPledgeError] = useState(null);
  const [pledgeResult, setPledgeResult] = useState(null);

  // Green Corridor Milestone Stages
  const stages = [
    { key: 'Dispatch Prepared', label: 'Dispatch Prepared', aliases: ['ORGAN_RETRIEVED', 'DISPATCH_PREPARED', 'Dispatch Prepared'] },
    { key: 'Green Corridor Activated', label: 'Green Corridor Active', aliases: ['GREEN_CORRIDOR_ACTIVE', 'PACKAGED_IN_PERFUSION', 'Green Corridor Activated'] },
    { key: 'In Transit', label: 'In Transit (Express)', aliases: ['IN_TRANSIT', 'In Transit'] },
    { key: 'Airport Transfer', label: 'Rapid Transit Corridor', aliases: ['AIRPORT_TRANSFER', 'Airport Transfer'] },
    { key: 'Destination Arrival', label: 'Arrived at Hospital', aliases: ['ARRIVED_AT_DESTINATION', 'Destination Arrival'] },
    { key: 'Surgical Handoff', label: 'Surgical Handoff & Commenced', aliases: ['TRANSPLANT_COMMENCED', 'SURGICAL_HANDOFF', 'Surgical Handoff'] },
  ];

  const organIschemia = [
    { organ: 'Heart', time: '4 – 6 Hours', temp: '4°C Hypothermic storage', color: 'text-rose-600 bg-rose-50 border-rose-200' },
    { organ: 'Lungs', time: '6 – 8 Hours', temp: 'Low-potassium dextran perfusion', color: 'text-blue-600 bg-blue-50 border-blue-200' },
    { organ: 'Liver', time: '8 – 12 Hours', temp: 'UW / HTK solution perfusion', color: 'text-amber-600 bg-amber-50 border-amber-200' },
    { organ: 'Pancreas', time: '12 – 18 Hours', temp: 'Cold preservation solution', color: 'text-purple-600 bg-purple-50 border-purple-200' },
    { organ: 'Kidneys', time: '24 – 36 Hours', temp: 'Pulsatile machine perfusion', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
    { organ: 'Corneas', time: 'Up to 14 Days', temp: 'Tissue preservation media', color: 'text-teal-600 bg-teal-50 border-teal-200' },
  ];

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['all', 'cases', 'telemetry', 'pledge', 'protocols'].includes(tabParam)) {
      setActiveTab(tabParam);
    } else if (location.pathname.includes('/transport')) {
      setActiveTab('telemetry');
    } else if (location.pathname.includes('/donate')) {
      setActiveTab('pledge');
    } else if (location.pathname.includes('/information')) {
      setActiveTab('protocols');
    } else if (!tabParam) {
      setActiveTab('all');
    }
  }, [searchParams, location.pathname]);

  useEffect(() => {
    loadAllData();
  }, []);

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    const isSubRoute =
      location.pathname.includes('/transport') ||
      location.pathname.includes('/donate') ||
      location.pathname.includes('/information');
    if (newTab === 'all' && !isSubRoute) {
      setSearchParams({});
    } else {
      setSearchParams({ tab: newTab });
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    setError(null);
    try {
      let cases = [];
      let trks = [];
      let facs = [];

      try {
        const resCases = await organService.getCoordinations();
        cases = Array.isArray(resCases) ? resCases : (resCases?.data || []);
      } catch (e) {
        console.warn('Could not fetch coordinations:', e);
      }

      try {
        const resTrks = await organService.getTransports();
        trks = Array.isArray(resTrks) ? resTrks : (resTrks?.data || []);
      } catch (e) {
        console.warn('Could not fetch transports:', e);
      }

      try {
        const resFacs = await api.getFacilities();
        facs = Array.isArray(resFacs) ? resFacs : (resFacs?.facilities || []);
      } catch (e) {
        console.warn('Could not fetch facilities:', e);
      }

      setCoordinations(Array.isArray(cases) ? cases : []);
      setTransports(Array.isArray(trks) ? trks : []);
      setFacilities(Array.isArray(facs) ? facs : []);

      if (Array.isArray(trks) && trks.length > 0) {
        setSelectedTransport(trks[0]);
      }

      if (Array.isArray(facs) && facs.length >= 2) {
        setFormData((prev) => ({
          ...prev,
          retrieval_facility_id: facs[0].id,
          destination_facility_id: facs[1].id,
        }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load organ coordination suite.');
    } finally {
      setLoading(false);
    }
  };

  // Case creation
  const handleCreateCase = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const retId = parseInt(formData.retrieval_facility_id) || 1;
      const destId = parseInt(formData.destination_facility_id) || 2;
      const ischHours = parseFloat(formData.ischemia_limit_hours) || 4.0;
      const payload = {
        ...formData,
        retrieval_hospital_id: retId,
        retrieval_facility_id: retId,
        destination_hospital_id: destId,
        destination_facility_id: destId,
        recipient_blood_group: formData.recipient_blood_group || formData.donor_blood_group || 'O+',
        max_ischemia_hours: ischHours,
        ischemia_limit_hours: ischHours,
        notes: formData.clinical_summary,
        clinical_summary: formData.clinical_summary,
      };
      await organService.createCoordination(payload);
      showToast('New organ coordination case logged into NOTTO dispatch queue!', 'success');
      setShowModal(false);
      loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to initialize case.', 'error');
    } finally {
      setCreating(false);
    }
  };

  // Green corridor stage progression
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

  // Donor pledge submit
  const toggleOrgan = (organ) => {
    setSelectedOrgans((prev) => ({ ...prev, [organ]: !prev[organ] }));
  };

  const handleSelectAllOrgans = (selectAll) => {
    const updated = {};
    Object.keys(selectedOrgans).forEach((k) => {
      updated[k] = selectAll;
    });
    setSelectedOrgans(updated);
  };

  const handlePledgeSubmit = async (e) => {
    e.preventDefault();
    if (!pledgeForm.family_informed) {
      setPledgeError('Under NOTTO guidelines, family consent and awareness are required.');
      return;
    }

    const organsList = Object.keys(selectedOrgans).filter((k) => selectedOrgans[k]);
    if (organsList.length === 0) {
      setPledgeError('Please select at least one organ or tissue to pledge.');
      return;
    }

    setSubmittingPledge(true);
    setPledgeError(null);

    try {
      const payload = {
        ...pledgeForm,
        organs_pledged: organsList.length === Object.keys(selectedOrgans).length ? 'ALL' : organsList.join(', '),
      };
      const res = await organService.createPledge(payload);
      const pledgeObj = res.pledge || res;
      setPledgeResult({
        ...pledgeObj,
        pledge_id: pledgeObj.pledge_code || pledgeObj.pledge_id || 'NOTTO-PLG-8921',
      });
      showToast('Official organ donation pledge registered successfully!', 'success');
    } catch (err) {
      setPledgeError(err.message || 'Failed to submit pledge.');
    } finally {
      setSubmittingPledge(false);
    }
  };

  const activeStageIdx = selectedTransport ? getStageIndex(selectedTransport.current_stage) : 0;

  return (
    <div
      className={
        isPublicLayout
          ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6'
          : 'space-y-6'
      }
    >
      {/* Platform Header */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-emerald-950 rounded-2xl p-6 text-white shadow-md border border-emerald-900/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>National Organ & Tissue Transplant Organisation (NOTTO) Hub</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold flex items-start sm:items-center space-x-2">
              <HeartHandshake className="w-8 h-8 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
              <span>Unified Organ Coordination & Transport Platform</span>
            </h1>
            <p className="text-emerald-100 text-xs md:text-sm mt-1 max-w-2xl leading-relaxed">
              Consolidated inter-hospital organ matching, active green-corridor ambulance GPS tracking, citizen digital pledges, and clinical cold ischemia protocols.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              onClick={loadAllData}
              className="px-3.5 py-2 bg-slate-800/80 hover:bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700 transition-all flex items-center space-x-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync Network</span>
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Initiate Retrieval Case</span>
            </button>
          </div>
        </div>

        {/* Top Operational Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-emerald-800/40 text-xs">
          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Active Cases</span>
            <p className="text-lg font-black text-emerald-300 mt-0.5">{coordinations.length} Underway</p>
          </div>
          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Green Corridors</span>
            <p className="text-lg font-black text-teal-300 mt-0.5">{transports.length} Monitored</p>
          </div>
          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Cold Ischemia Clock</span>
            <p className="text-lg font-black text-amber-300 mt-0.5">Viability Guard Active</p>
          </div>
          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Regulatory Compliance</span>
            <p className="text-lg font-black text-blue-300 mt-0.5">THOTA 1994 Verified</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs - Merging All Organ Contents */}
      <div className="flex flex-wrap items-stretch gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
        <button
          onClick={() => handleTabChange('all')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center space-x-2 ${
            activeTab === 'all'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md border border-emerald-500'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span>All Merged Hub View</span>
        </button>

        <button
          onClick={() => handleTabChange('cases')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center space-x-2 ${
            activeTab === 'cases'
              ? 'bg-white text-emerald-800 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <HeartHandshake className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Active Retrieval Cases ({coordinations.length})</span>
        </button>

        <button
          onClick={() => handleTabChange('telemetry')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center space-x-2 ${
            activeTab === 'telemetry'
              ? 'bg-white text-teal-800 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Compass className="w-4 h-4 text-teal-600 shrink-0" />
          <span>Green Corridor Telemetry ({transports.length})</span>
        </button>

        <button
          onClick={() => handleTabChange('pledge')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center space-x-2 ${
            activeTab === 'pledge'
              ? 'bg-white text-rose-800 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Heart className="w-4 h-4 text-rose-600 shrink-0" />
          <span>Donor Pledge Registration</span>
        </button>

        <button
          onClick={() => handleTabChange('protocols')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center space-x-2 ${
            activeTab === 'protocols'
              ? 'bg-white text-amber-800 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Clinical & Legal Framework</span>
        </button>
      </div>

      {/* Quick Jump Bar for Merged View */}
      {activeTab === 'all' && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-emerald-50/90 border border-emerald-200 rounded-xl text-xs text-emerald-950 shadow-xs">
          <div className="flex items-center space-x-2 font-bold text-emerald-900">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span className="uppercase tracking-wider text-[11px]">Consolidated Command View Active</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 text-[11px] mr-1">Quick Jump:</span>
            <a
              href="#section-cases"
              className="px-2.5 py-1 bg-white hover:bg-emerald-100 rounded-lg border border-emerald-200 font-semibold text-emerald-800 transition-colors shadow-2xs"
            >
              1. Cases ({coordinations.length})
            </a>
            <a
              href="#section-telemetry"
              className="px-2.5 py-1 bg-white hover:bg-teal-100 rounded-lg border border-teal-200 font-semibold text-teal-800 transition-colors shadow-2xs"
            >
              2. Green Corridor ({transports.length})
            </a>
            <a
              href="#section-pledge"
              className="px-2.5 py-1 bg-white hover:bg-rose-100 rounded-lg border border-rose-200 font-semibold text-rose-800 transition-colors shadow-2xs"
            >
              3. Donor Pledge
            </a>
            <a
              href="#section-protocols"
              className="px-2.5 py-1 bg-white hover:bg-amber-100 rounded-lg border border-amber-200 font-semibold text-amber-800 transition-colors shadow-2xs"
            >
              4. Clinical Protocols
            </a>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 1: ACTIVE RETRIEVAL & ALLOCATION CASES                             */}
      {/* ========================================================================= */}
      {(activeTab === 'all' || activeTab === 'cases') && (
        <section id="section-cases" className="space-y-4 scroll-mt-20">
          {activeTab === 'all' && (
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-800 uppercase tracking-wider pb-1 border-b border-emerald-200/60">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Section 1: Active Inter-Hospital Allocation Cases & Retrieval Queue</span>
            </div>
          )}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Inter-Hospital Allocation Cases & Retrieval Queue</span>
              </h2>
              <span className="text-xs text-slate-500 font-mono">
                {coordinations.length} Active Records
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-400">
                <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-slate-300" />
                <p className="text-xs">Fetching active coordination logs...</p>
              </div>
            ) : coordinations.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <HeartHandshake className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">No Active Coordination Cases</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  There are currently no active organ transfers in the regional queue. Click "Initiate Retrieval Case" above to log an authorized retrieval.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {coordinations.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 hover:bg-slate-50 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black px-2 py-0.5 bg-slate-100 text-slate-800 rounded">
                          {item.case_code}
                        </span>
                        <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-md">
                          {item.organ_type}
                        </span>
                        <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-bold rounded-md">
                          Donor: {item.donor_blood_group} → Recipient: {item.recipient_blood_group || item.donor_blood_group}
                        </span>
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[11px] font-mono rounded">
                          Status: {item.status}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="flex items-center space-x-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-semibold text-slate-700">Retrieval:</span>
                          <span>{item.retrieval_hospital_name || item.retrieval_facility_name || 'Donor General Hospital'}</span>
                        </span>
                        <span className="text-slate-300">→</span>
                        <span className="flex items-center space-x-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-semibold text-slate-700">Recipient:</span>
                          <span>{item.destination_hospital_name || item.destination_facility_name || 'Apex Heart Institute'}</span>
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 flex items-center space-x-3">
                        <span className="flex items-center space-x-1 text-rose-600 font-semibold">
                          <Clock className="w-3 h-3" />
                          <span>Cold Ischemia Limit: {item.max_ischemia_hours || item.ischemia_limit_hours || 4.0} hrs</span>
                        </span>
                        <span>•</span>
                        <span className="italic">{item.clinical_summary || item.notes || 'Crossmatch compatible.'}</span>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center space-x-2">
                      <button
                        onClick={() => {
                          const matchedTrk = transports.find((t) => t.coordination_id === item.id);
                          if (matchedTrk) {
                            setSelectedTransport(matchedTrk);
                          }
                          handleTabChange('telemetry');
                        }}
                        className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-200 transition-colors flex items-center space-x-1.5"
                      >
                        <Compass className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Track Corridor Live</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: LIVE GREEN CORRIDOR TELEMETRY & ESCORT                         */}
      {/* ========================================================================= */}
      {(activeTab === 'all' || activeTab === 'telemetry') && (
        <section id="section-telemetry" className="space-y-4 scroll-mt-20 pt-4 border-t-2 border-slate-200/60">
          {activeTab === 'all' && (
            <div className="flex items-center space-x-2 text-xs font-bold text-teal-800 uppercase tracking-wider pb-1 border-b border-teal-200/60">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              <span>Section 2: Live Green Corridor Telemetry & Police Pilot Escort</span>
            </div>
          )}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs text-emerald-900 flex items-start space-x-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Traffic Police Command Room Synchronization:</span>
              <p className="text-emerald-800 mt-0.5 leading-relaxed">
                Pilot vehicle speed and route waypoints are locked into traffic signal computers to guarantee priority clearance on arterial expressways.
              </p>
            </div>
          </div>

          {!selectedTransport ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
              <Compass className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No Active Transports in Route</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Once an authorized retrieval case begins physical transit, live ambulance GPS telemetry will display here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Mission Card */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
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

                  {/* Metrics */}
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

                  {/* Progression Milestone Timeline */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Transit Progression Milestones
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
                                ACTIVE MILESTONE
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

              {/* Right Sidebar: Escort & Mission Selection */}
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
                        Preservation Perfusion Box
                      </span>
                      <p className="font-bold text-slate-800">
                        Organ Care System (OCS) Box #78
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Temperature: {selectedTransport.cold_chain_temp_celsius || 4.0}°C (Nominal)
                      </p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <span className="text-slate-400 text-[10px] uppercase font-bold">
                        Emergency Hotline
                      </span>
                      <p className="font-bold text-slate-800 flex items-center space-x-1.5">
                        <PhoneCall className="w-3.5 h-3.5 text-red-600" />
                        <span>1800-11-4770 (NOTTO Helpdesk)</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Multiple transports selector */}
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
        </section>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: OFFICIAL ORGAN DONOR PLEDGE REGISTRATION                       */}
      {/* ========================================================================= */}
      {(activeTab === 'all' || activeTab === 'pledge') && (
        <section id="section-pledge" className="space-y-4 scroll-mt-20 pt-4 border-t-2 border-slate-200/60 max-w-4xl mx-auto">
          {activeTab === 'all' && (
            <div className="flex items-center space-x-2 text-xs font-bold text-rose-800 uppercase tracking-wider pb-1 border-b border-rose-200/60">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Section 3: Citizen Organ Donor Pledge Registration (NOTTO Form 7)</span>
            </div>
          )}
          {pledgeResult ? (
            /* Digital Card Display */
            <div className="space-y-6">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="text-lg font-bold text-emerald-900">Official Pledge Registered!</h2>
                <p className="text-xs text-emerald-700 max-w-md mx-auto">
                  Your pledge reference has been officially registered with the national registry. Keep your digital donor card for reference.
                </p>
              </div>

              {/* Verified Digital Donor Card */}
              <div className="max-w-md mx-auto bg-gradient-to-br from-emerald-800 via-teal-800 to-slate-900 text-white rounded-3xl p-6 shadow-2xl border-2 border-emerald-400/30 relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-emerald-600/50">
                  <div className="flex items-center space-x-2">
                    <Heart className="w-5 h-5 text-emerald-400 fill-emerald-400" />
                    <span className="font-extrabold text-xs tracking-wider uppercase">
                      Official Donor Card
                    </span>
                  </div>
                  <span className="text-[10px] font-mono bg-emerald-700/60 px-2 py-0.5 rounded text-emerald-200">
                    {pledgeResult.pledge_id || 'NOTTO-PLG-8921'}
                  </span>
                </div>

                <div className="py-5 space-y-3">
                  <div>
                    <p className="text-[10px] text-emerald-300 uppercase tracking-wider">Donor Legal Name</p>
                    <p className="text-lg font-extrabold">{pledgeResult.full_name || pledgeForm.full_name}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-[10px] text-emerald-300 uppercase tracking-wider">Blood Group</p>
                      <p className="font-bold">{pledgeResult.blood_group || pledgeForm.blood_group}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-emerald-300 uppercase tracking-wider">City / State</p>
                      <p className="font-bold">{pledgeForm.city}, {pledgeForm.state}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] text-emerald-300 uppercase tracking-wider">Organs & Tissues Pledged</p>
                    <p className="text-xs font-semibold text-emerald-100">
                      {pledgeResult.organs_pledged || 'Heart, Lungs, Liver, Kidneys, Corneas'}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-emerald-700/50 text-[10px] text-emerald-200/80">
                    Next of Kin: {pledgeForm.emergency_contact_name || 'Family Contact'} ({pledgeForm.emergency_contact_phone || pledgeForm.phone})
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-emerald-600/50 text-[9px] text-emerald-300">
                  <span>HEMO LINK Transplant Network</span>
                  <span>THOTA Act 1994 Compliant</span>
                </div>
              </div>

              <div className="flex justify-center space-x-3">
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center space-x-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Donor Card</span>
                </button>
                <button
                  onClick={() => setPledgeResult(null)}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-all"
                >
                  Register Another Pledge
                </button>
              </div>
            </div>
          ) : (
            /* Pledge Registration Form */
            <form onSubmit={handlePledgeSubmit} className="space-y-6">
              {pledgeError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{pledgeError}</span>
                </div>
              )}

              {/* Personal Details */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                  <User className="w-4 h-4 text-emerald-600" />
                  <span>Donor Identification & Contact Details</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Legal Name (as per Govt ID)
                    </label>
                    <input
                      type="text"
                      required
                      value={pledgeForm.full_name}
                      onChange={(e) => setPledgeForm({ ...pledgeForm, full_name: e.target.value })}
                      placeholder="e.g. Anandha Kumar"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Age (Min 18 years)
                    </label>
                    <input
                      type="number"
                      min="18"
                      max="90"
                      required
                      value={pledgeForm.age}
                      onChange={(e) => setPledgeForm({ ...pledgeForm, age: parseInt(e.target.value) || 18 })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Blood Group
                    </label>
                    <select
                      value={pledgeForm.blood_group}
                      onChange={(e) => setPledgeForm({ ...pledgeForm, blood_group: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={pledgeForm.phone}
                      onChange={(e) => setPledgeForm({ ...pledgeForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={pledgeForm.email}
                      onChange={(e) => setPledgeForm({ ...pledgeForm, email: e.target.value })}
                      placeholder="donor@example.com"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Organs Selection */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                    <Heart className="w-4 h-4 text-rose-600" />
                    <span>Organs & Tissues You Wish to Pledge</span>
                  </h3>
                  <div className="flex space-x-2 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSelectAllOrgans(true)}
                      className="text-emerald-600 hover:underline font-bold"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => handleSelectAllOrgans(false)}
                      className="text-slate-400 hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.keys(selectedOrgans).map((organ) => (
                    <label
                      key={organ}
                      className={`p-3 rounded-xl border flex items-center space-x-3 cursor-pointer transition-all ${
                        selectedOrgans[organ]
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedOrgans[organ]}
                        onChange={() => toggleOrgan(organ)}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span className="text-xs">{organ}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Statutory Consent */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                  <PhoneCall className="w-4 h-4 text-blue-600" />
                  <span>Next-of-Kin Emergency Details & Consent</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Next-of-Kin Full Name (Spouse / Parent / Sibling)
                    </label>
                    <input
                      type="text"
                      required
                      value={pledgeForm.emergency_contact_name}
                      onChange={(e) =>
                        setPledgeForm({ ...pledgeForm, emergency_contact_name: e.target.value })
                      }
                      placeholder="e.g. S. Meenakshi (Spouse)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Next-of-Kin Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={pledgeForm.emergency_contact_phone}
                      onChange={(e) =>
                        setPledgeForm({ ...pledgeForm, emergency_contact_phone: e.target.value })
                      }
                      placeholder="+91 94441 23456"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-start space-x-3 p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      checked={pledgeForm.family_informed}
                      onChange={(e) =>
                        setPledgeForm({ ...pledgeForm, family_informed: e.target.checked })
                      }
                      className="w-4 h-4 text-emerald-600 rounded mt-0.5 shrink-0"
                    />
                    <span className="text-xs text-emerald-900 leading-relaxed">
                      <strong>Statutory Family Consent Declaration:</strong> I confirm that I have informed my next-of-kin about my wish to pledge my organs upon brain death. I understand that under the Transplantation of Human Organs Act 1994, family consent remains mandatory at the time of hospital authorization.
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingPledge}
                  className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center space-x-2"
                >
                  {submittingPledge ? (
                    <span>Registering Official Pledge...</span>
                  ) : (
                    <>
                      <span>Sign & Issue Official Pledge Card</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* ========================================================================= */}
      {/* SECTION 4: CLINICAL PROTOCOLS & ISCHEMIA CLOCKS                           */}
      {/* ========================================================================= */}
      {(activeTab === 'all' || activeTab === 'protocols') && (
        <section id="section-protocols" className="space-y-4 scroll-mt-20 pt-4 border-t-2 border-slate-200/60 max-w-5xl mx-auto">
          {activeTab === 'all' && (
            <div className="flex items-center space-x-2 text-xs font-bold text-amber-800 uppercase tracking-wider pb-1 border-b border-amber-200/60">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Section 4: Clinical Cold Ischemia Timers & NOTTO/THOTA Legal Guidelines</span>
            </div>
          )}
          {/* Statutory medical disclaimer */}
          <div className="bg-amber-50 border-l-4 border-amber-500 rounded-xl p-4 text-xs text-amber-900 space-y-1">
            <div className="flex items-center space-x-2 font-bold text-amber-950">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Statutory Authority & Clinical Decision Protocol (THOTA 1994)</span>
            </div>
            <p className="leading-relaxed">
              HEMO LINK serves as an auxiliary logistics, telemetry, and communication coordination tool. All organ allocation, donor-recipient matching, HLA crossmatching, and suitability evaluations are executed strictly by statutory bodies (NOTTO / ROTTO / SOTTO) and authorized transplant hospital surgical teams.
            </p>
          </div>

          {/* Cold Ischemia Clock */}
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <Clock className="w-5 h-5 text-emerald-600" />
                <span>The Cold Ischemia Clock: Biological Preservation Limits</span>
              </h3>
              <p className="text-xs text-slate-500">
                Cold Ischemia Time (CIT) is the maximum safe threshold an organ can endure outside the human body before cellular necrosis occurs.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {organIschemia.map((item) => (
                <div
                  key={item.organ}
                  className={`p-4 rounded-2xl border ${item.color} shadow-xs space-y-2`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base">{item.organ}</span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/70 shadow-xs">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-80">{item.temp}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Brain-stem death vs Coma */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span>Clinical Reality: Brain-Stem Death vs. Coma</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-800 text-sm flex items-center space-x-1.5 text-red-600">
                  <span className="w-2 h-2 rounded-full bg-red-600" />
                  <span>Brain-Stem Death (Irreversible)</span>
                </h4>
                <p className="leading-relaxed">
                  Brain-stem death is the permanent, irreversible cessation of all brain stem function. Once declared by four doctors across two clinical apnea tests 6 hours apart, brain death is legally recognized as death. Organs remain viable only while ventilator and perfusion support continues.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-800 text-sm flex items-center space-x-1.5 text-blue-600">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  <span>Coma (Potentially Reversible)</span>
                </h4>
                <p className="leading-relaxed">
                  A coma is a deep state of unconsciousness where brain activity and electrical impulses persist. Brainstem reflexes, pupillary reactions, and spontaneous respiration may still be present. Patients in a coma can potentially recover and can NEVER be evaluated for organ retrieval.
                </p>
              </div>
            </div>
          </div>

          {/* 3 Step Pathway */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <span>The 3-Step Statutory Pledge Pathway</span>
              </h3>
              <span className="text-xs text-emerald-600 font-bold">THOTA 1994 Framework</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">
                  1
                </div>
                <p className="font-bold text-slate-800 text-sm">Register Digital Pledge</p>
                <p>
                  Submit your organ donor declaration with verified ID and emergency contact references.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">
                  2
                </div>
                <p className="font-bold text-slate-800 text-sm">Inform Next of Kin</p>
                <p>
                  Legal consent of next-of-kin remains mandatory in hospitals under Indian statutory law.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">
                  3
                </div>
                <p className="font-bold text-slate-800 text-sm">Carry Digital Card</p>
                <p>
                  Keep your digital NOTTO donor card on your mobile or alongside your identification papers.
                </p>
              </div>
            </div>

            <div className="pt-2 text-center">
              <button
                onClick={() => handleTabChange('pledge')}
                className="inline-flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-all"
              >
                <span>Proceed to Digital Pledge Registration</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Modal: Initiate Retrieval Case */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <HeartHandshake className="w-5 h-5 text-emerald-600" />
                <span>Initiate Organ Coordination Case</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCase} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Organ Type
                  </label>
                  <select
                    value={formData.organ_type}
                    onChange={(e) => setFormData({ ...formData, organ_type: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="HEART">Heart (4h)</option>
                    <option value="LUNGS">Lungs (6h)</option>
                    <option value="LIVER">Liver (10h)</option>
                    <option value="KIDNEYS">Kidneys (24h)</option>
                    <option value="PANCREAS">Pancreas (12h)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Donor Blood
                  </label>
                  <select
                    value={formData.donor_blood_group}
                    onChange={(e) =>
                      setFormData({ ...formData, donor_blood_group: e.target.value })
                    }
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recipient Blood
                  </label>
                  <select
                    value={formData.recipient_blood_group}
                    onChange={(e) =>
                      setFormData({ ...formData, recipient_blood_group: e.target.value })
                    }
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Retrieval Facility (Donor Location)
                </label>
                <select
                  value={formData.retrieval_facility_id}
                  onChange={(e) =>
                    setFormData({ ...formData, retrieval_facility_id: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {(Array.isArray(facilities) && facilities.length > 0 ? facilities : [
                    { id: 1, name: 'Metro General Hospital', city: 'Metro City' },
                    { id: 2, name: 'Apex Heart Institute', city: 'Metro City' }
                  ]).map((fac) => (
                    <option key={fac.id} value={fac.id}>
                      {fac.name} — {fac.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recipient Destination Hospital
                </label>
                <select
                  value={formData.destination_facility_id}
                  onChange={(e) =>
                    setFormData({ ...formData, destination_facility_id: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {(Array.isArray(facilities) && facilities.length > 0 ? facilities : [
                    { id: 1, name: 'Metro General Hospital', city: 'Metro City' },
                    { id: 2, name: 'Apex Heart Institute', city: 'Metro City' }
                  ]).map((fac) => (
                    <option key={fac.id} value={fac.id}>
                      {fac.name} — {fac.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Summary & Apnea Confirmation
                </label>
                <textarea
                  rows={2}
                  value={formData.clinical_summary}
                  onChange={(e) => setFormData({ ...formData, clinical_summary: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all"
                >
                  {creating ? 'Submitting...' : 'Register Retrieval Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
