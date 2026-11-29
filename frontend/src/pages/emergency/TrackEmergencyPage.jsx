import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Building2,
  Phone,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Zap
} from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { StatusBadge, UrgencyBadge } from '../../components/common/Badge';
import { formatDate, formatShortDate } from '../../utils/formatters';
import EmergencySimulationModal from '../../components/emergency/EmergencySimulationModal';

const LIFECYCLE_STATUSES = [
  'Submitted',
  'Verification Pending',
  'Searching',
  'Potential Source Found',
  'Awaiting Hospital Confirmation',
  'Fulfilled',
  'Cancelled'
];

export default function TrackEmergencyPage({ isPublicLayout = false }) {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useApp();
  const trackBasePath = isPublicLayout ? '/track-emergency' : '/emergency/track';

  const [searchCode, setSearchCode] = useState(requestId || 'LL-1001');
  const [requestData, setRequestData] = useState(null);
  const [recommendedSources, setRecommendedSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Status transition state
  const [newStatus, setNewStatus] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [simModalOpen, setSimModalOpen] = useState(false);

  const fetchRequest = async (code) => {
    if (!code) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getEmergencyRequest(code);
      setRequestData(data);
      setNewStatus(data.status);

      // Fetch potential sources from AI / recommendation service
      const sourceResp = await api.recommendSources({
        blood_group: data.blood_group,
        component: data.component,
        units_required: data.units_required,
        urgency: data.urgency,
        requesting_facility_id: data.requesting_facility_id
      });
      setRecommendedSources(sourceResp.sources || []);
    } catch (err) {
      setError(err.message || 'Unable to locate emergency request.');
      setRequestData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (requestId) {
      setSearchCode(requestId);
      fetchRequest(requestId);
    }
  }, [requestId]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchCode.trim()) {
      navigate(`${trackBasePath}/${searchCode.trim().toUpperCase()}`);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!requestData || !newStatus) return;
    setUpdatingStatus(true);
    try {
      const updated = await api.updateEmergencyRequestStatus(requestData.request_code, {
        new_status: newStatus,
        notes: statusNotes || `Lifecycle transition to ${newStatus}`,
        updated_by: 'Staff Coordinator'
      });
      setRequestData(updated);
      setStatusNotes('');
      showToast(`Request ${requestData.request_code} updated to ${newStatus}.`, 'success');
    } catch (err) {
      showToast('Error updating status: ' + err.message, 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Track Emergency Request
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time audit trail and verified source matching for emergency requisitions.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setSimModalOpen(true)}
            className="flex items-center space-x-1.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-bold px-3 py-2 rounded-lg shadow-sm transition-all shadow-red-900/20 active:scale-95"
          >
            <Zap className="w-3.5 h-3.5 fill-current text-amber-200 animate-pulse" />
            <span>Launch Live Simulation</span>
          </button>

          <form onSubmit={handleSearchSubmit} className="flex items-center space-x-2">
            <div className="relative">
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="e.g. LL-1001"
                className="text-xs font-mono border border-slate-300 rounded-lg pl-8 pr-3 py-2 w-44 text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
            <button
              type="submit"
              className="px-3 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-lg shadow-sm"
            >
              Track
            </button>
          </form>
        </div>
      </div>

      {loading && (
        <div className="p-8 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto text-red-500 mb-2" />
          Retrieving coordination request and scanning regional inventory...
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {requestData && !loading && (
        <div className="space-y-6">
          
          {/* Main Request Summary Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <span className="text-xl font-mono font-bold text-slate-900">
                  {requestData.request_code}
                </span>
                <StatusBadge status={requestData.status} />
                <UrgencyBadge urgency={requestData.urgency} />
              </div>
              <span className="text-xs text-slate-400">
                Created {formatDate(requestData.created_at)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 text-xs">
              <div>
                <p className="text-slate-400 uppercase tracking-wider text-[10px]">Blood Group</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">{requestData.blood_group}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase tracking-wider text-[10px]">Component</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">{requestData.component}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase tracking-wider text-[10px]">Units Required / Fulfilled</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">
                  <span className="text-slate-900">{requestData.units_required} required</span>
                  <span className="text-slate-400 mx-1">/</span>
                  <span className="text-emerald-600">{requestData.units_fulfilled} fulfilled</span>
                </p>
              </div>
              <div>
                <p className="text-slate-400 uppercase tracking-wider text-[10px]">Requesting Facility</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {requestData.requesting_facility_name || `Facility #${requestData.requesting_facility_id}`}
                </p>
              </div>
            </div>

            {requestData.notes && (
              <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Clinical Notes: </span>
                {requestData.notes}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>Contact: {requestData.contact_name} ({requestData.contact_phone})</span>
              </div>
              {requestData.patient_id_anon && (
                <span className="font-mono text-slate-400">Ref: {requestData.patient_id_anon}</span>
              )}
            </div>
          </div>

          {/* Potential Matching Sources Section */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>Potential Source Facilities ({recommendedSources.length})</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Eligible, non-expired inventory located within the regional network. Direct confirmation required.
                </p>
              </div>
              <span className="text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-full font-medium">
                AI Source Matcher
              </span>
            </div>

            {recommendedSources.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg">
                No matching verified stock currently available across regional network facilities.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recommendedSources.map((source, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-xl p-4 hover:border-indigo-300 transition-colors bg-slate-50/50 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <h3 className="font-bold text-sm text-slate-900">{source.facility_name}</h3>
                          {source.is_verified && (
                            <ShieldCheck className="w-4 h-4 text-emerald-600" title="Verified Facility" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {source.address}, {source.city} ({source.estimated_distance_km} km)
                        </p>
                      </div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {source.recommendation_score} / 100
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs py-2 px-3 bg-white border border-slate-200 rounded-lg">
                      <div>
                        <span className="text-slate-400">Available:</span>{' '}
                        <span className="font-bold text-slate-900">{source.eligible_units_available} Units</span>{' '}
                        <span className="text-slate-500 font-mono">({source.blood_group})</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Shelf Life:</span>{' '}
                        <span className="font-medium text-slate-700">{source.days_to_expiry_earliest}d left</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      {source.ranking_reasons?.slice(0, 2).map((r, i) => (
                        <div key={i} className="flex items-center text-[11px] text-slate-600">
                          <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mr-1.5"></span>
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Call: {source.contact_phone}</span>
                      <span className="text-[10px] uppercase font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Confirmation Required
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Status Transition Control */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Update Request Lifecycle Status
            </h2>
            <form onSubmit={handleStatusUpdate} className="flex flex-col sm:flex-row items-end gap-3">
              <div className="w-full sm:w-1/3">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  New Lifecycle Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  {LIFECYCLE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:flex-1">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Transition Notes / Action Reason
                </label>
                <input
                  type="text"
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  placeholder="e.g. Contacted Central Blood Bank; 2 units packed for courier transit"
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <button
                type="submit"
                disabled={updatingStatus}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors shrink-0"
              >
                {updatingStatus ? 'Updating...' : 'Commit Status'}
              </button>
            </form>
          </div>

          {/* Audit Trail Timeline */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Status History Audit Trail ({requestData.status_history?.length || 0})</span>
            </h2>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {requestData.status_history?.map((hist, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-6 top-1 w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white ring-2 ring-red-100" />
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-xs text-slate-900">{hist.new_status}</span>
                      {hist.previous_status && (
                        <span className="text-[10px] text-slate-400">
                          (from {hist.previous_status})
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">· {formatDate(hist.timestamp)}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{hist.notes || 'Status updated.'}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 font-mono">By: {hist.updated_by}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      <EmergencySimulationModal
        isOpen={simModalOpen}
        onClose={() => setSimModalOpen(false)}
        trackBasePath={trackBasePath}
      />
    </div>
  );
}
