import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Compass,
  Building2,
  ShieldCheck,
  ShieldAlert,
  Phone,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Sparkles
} from 'lucide-react';
import { api } from '../../services/api';

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
const COMPONENTS = ['RBC', 'Whole Blood', 'Platelets', 'Plasma', 'Cryoprecipitate'];
const URGENCIES = ['Routine', 'Urgent', 'Critical'];

export default function SourceRecommendationPage() {
  const { facilities, activeFacilityId } = useOutletContext();

  const [bloodGroup, setBloodGroup] = useState('O-');
  const [component, setComponent] = useState('RBC');
  const [unitsRequired, setUnitsRequired] = useState(2);
  const [urgency, setUrgency] = useState('Critical');
  const [requestingFacId, setRequestingFacId] = useState(activeFacilityId || (facilities?.[0]?.id || 1));

  const [recommendationResult, setRecommendationResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runRecommendation = async () => {
    setLoading(true);
    try {
      const data = await api.recommendSources({
        blood_group: bloodGroup,
        component: component,
        units_required: Number(unitsRequired),
        urgency: urgency,
        requesting_facility_id: requestingFacId ? Number(requestingFacId) : undefined
      });
      setRecommendationResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runRecommendation();
  }, [bloodGroup, component, unitsRequired, urgency, requestingFacId]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-teal-600 font-semibold text-xs uppercase tracking-wider mb-1">
          <Compass className="w-4 h-4" />
          <span>Intelligent Source Discovery</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Potential Source Recommendation Engine
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Multi-factor optimization algorithm matching emergency requests against regional verified inventory.
        </p>
      </div>

      {/* Simulator Inputs Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
          <Sparkles className="w-4 h-4 text-teal-600" />
          <span>Requisition Parameters & Constraint Matrix</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Requesting Facility</label>
            <select
              value={requestingFacId}
              onChange={(e) => setRequestingFacId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
            >
              {facilities?.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Target Blood Group</label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-800 font-bold"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Component Fraction</label>
            <select
              value={component}
              onChange={(e) => setComponent(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
            >
              {COMPONENTS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Units Required</label>
            <input
              type="number"
              min="1"
              max="20"
              value={unitsRequired}
              onChange={(e) => setUnitsRequired(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Urgency</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-800 font-bold"
            >
              {URGENCIES.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Applied Criteria Checklist */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-2">
        <p className="font-bold uppercase tracking-wider text-slate-700">
          Scoring Formulation & Exclusion Filter Rules:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
          {recommendationResult?.matching_criteria_applied?.map((crit, i) => (
            <div key={i} className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>{crit}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Ranked Source Recommendations */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Ranked Candidate Facilities ({recommendationResult?.sources_found_count || 0} Matches)
          </h2>
          <span className="text-xs text-slate-400 font-mono">
            Sorted by Weighted Multi-Factor Score (0-100)
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto text-teal-600 mb-2" />
            Evaluating regional network distances and shelf-life buffers...
          </div>
        ) : recommendationResult?.sources?.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
            No compatible, non-expired inventory found across regional facilities matching this requisition.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendationResult?.sources?.map((s, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 hover:border-teal-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <h3 className="font-bold text-sm text-slate-900">{s.facility_name}</h3>
                      {s.is_verified && (
                        <ShieldCheck className="w-4 h-4 text-emerald-600" title="Accredited Facility" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.address}, {s.city} · <strong className="text-slate-700">{s.estimated_distance_km} km away</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 block">
                      {s.recommendation_score} / 100
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Rank Score</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Stock Available</span>
                    <span className="font-bold text-slate-900">
                      {s.eligible_units_available} Units{' '}
                      <span className="font-mono text-indigo-700">({s.blood_group})</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Shelf-Life Buffer</span>
                    <span className="font-bold text-slate-900">{s.days_to_expiry_earliest} Days Left</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Evaluation Reasons:</p>
                  {s.ranking_reasons?.map((r, i) => (
                    <div key={i} className="flex items-center space-x-1.5 text-xs text-slate-600">
                      <span className="w-1.5 h-1.5 bg-teal-500 rounded-full shrink-0"></span>
                      <span>{r}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center space-x-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>Call: {s.contact_phone}</span>
                  </div>
                  <span className="text-[10px] uppercase font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Confirmation Mandatory
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
