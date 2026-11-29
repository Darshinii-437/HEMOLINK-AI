import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { FileText, Filter, ArrowRight, RefreshCw, PlusCircle, Radio } from 'lucide-react';
import { api, donorService } from '../../services/api';
import { StatusBadge, UrgencyBadge } from '../../components/common/Badge';
import { formatDate } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/common/Modal';

const STATUSES = [
  'All',
  'Submitted',
  'Verification Pending',
  'Searching',
  'Potential Source Found',
  'Awaiting Hospital Confirmation',
  'Fulfilled',
  'Cancelled'
];
const URGENCIES = ['All', 'Critical', 'Urgent', 'Routine'];

export default function HospitalRequestsPage() {
  const { activeFacilityId, facilities = [] } = useOutletContext();
  const { showToast } = useApp();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState('All');

  // SOS Broadcast Modal State
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [sosSubmitting, setSosSubmitting] = useState(false);
  const [sosForm, setSosForm] = useState({
    blood_group: 'O-',
    component: 'RBC',
    urgency: 'Critical',
    units_needed: 2,
    facility_id: activeFacilityId || '',
    request_code: '',
    message: 'Immediate emergency blood units needed for acute trauma care.'
  });

  const openSosModal = (req = null) => {
    setSosForm({
      blood_group: req?.blood_group || 'O-',
      component: req?.component || 'RBC',
      urgency: req?.urgency || 'Critical',
      units_needed: req?.units_required || 2,
      facility_id: req?.requesting_facility_id || activeFacilityId || (facilities?.[0]?.id || 1),
      request_code: req?.request_code || '',
      message: req
        ? `Urgent callout for ${req.blood_group} (${req.component}) at ${req.requesting_facility_name || 'Trauma Hospital'} (Ref: ${req.request_code}).`
        : 'Immediate emergency blood units needed for acute surgical trauma care.'
    });
    setIsSosOpen(true);
  };

  const handleBroadcastSos = async (e) => {
    e.preventDefault();
    setSosSubmitting(true);
    try {
      const res = await donorService.createAlert({
        ...sosForm,
        facility_id: sosForm.facility_id ? Number(sosForm.facility_id) : undefined,
        units_needed: Number(sosForm.units_needed)
      });
      showToast(res.message || 'Emergency SOS broadcast sent to donor network!', 'success');
      setIsSosOpen(false);
    } catch (err) {
      showToast(err.message || 'Failed to broadcast donor alert.', 'error');
    } finally {
      setSosSubmitting(false);
    }
  };

  const loadRequests = async () => {
    setLoading(true);
    try {
      const data = await api.getEmergencyRequests({
        facility_id: activeFacilityId || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        urgency: urgencyFilter !== 'All' ? urgencyFilter : undefined
      });
      setRequests(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [activeFacilityId, statusFilter, urgencyFilter]);

  return (
    <div className="space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4" />
            <span>Requisition Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Emergency Blood Requisitions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit history, coordination status, and fulfillment tracking for all facility requests.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadRequests}
            className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => openSosModal(null)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors"
          >
            <Radio className="w-4 h-4" />
            <span>Broadcast Donor SOS</span>
          </button>
          <Link
            to="/emergency/request"
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Requisition</span>
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="font-semibold text-slate-700">Filter Requests:</span>
        </div>

        <div>
          <label className="text-slate-500 mr-1.5">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1 text-xs bg-white text-slate-800 focus:outline-none"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-slate-500 mr-1.5">Urgency:</label>
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1 text-xs bg-white text-slate-800 focus:outline-none"
          >
            {URGENCIES.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Facility</th>
                <th className="p-3.5">Blood Group & Component</th>
                <th className="p-3.5">Units (Req/Fulfilled)</th>
                <th className="p-3.5">Urgency</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Created Date</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-400">
                    No emergency requests found matching current filters.
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-blue-600">
                      {r.request_code}
                    </td>
                    <td className="p-3.5 font-medium text-slate-800">
                      {r.requesting_facility_name || `Facility #${r.requesting_facility_id}`}
                    </td>
                    <td className="p-3.5">
                      <span className="font-bold text-slate-900">{r.blood_group}</span>{' '}
                      <span className="text-slate-500">({r.component})</span>
                    </td>
                    <td className="p-3.5">
                      <span className="font-bold text-slate-900">{r.units_required}</span>
                      <span className="text-slate-400 mx-1">/</span>
                      <span className="text-emerald-600 font-bold">{r.units_fulfilled}</span>
                    </td>
                    <td className="p-3.5">
                      <UrgencyBadge urgency={r.urgency} />
                    </td>
                    <td className="p-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="p-3.5 text-slate-500">
                      {formatDate(r.created_at)}
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {!['Fulfilled', 'Cancelled'].includes(r.status) && (
                        <button
                          type="button"
                          onClick={() => openSosModal(r)}
                          className="px-2.5 py-1 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded transition-colors inline-flex items-center space-x-1"
                        >
                          <Radio className="w-3 h-3" />
                          <span>SOS</span>
                        </button>
                      )}
                      <Link
                        to={`/emergency/track/${r.request_code}`}
                        className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors inline-flex items-center space-x-1"
                      >
                        <span>Track</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        title="Broadcast Emergency Donor SOS Alert"
      >
        <form onSubmit={handleBroadcastSos} className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
              <select
                value={sosForm.blood_group}
                onChange={(e) => setSosForm({ ...sosForm, blood_group: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white font-bold"
              >
                {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Component</label>
              <select
                value={sosForm.component}
                onChange={(e) => setSosForm({ ...sosForm, component: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                {['RBC', 'Whole Blood', 'Platelets', 'Plasma'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Units Needed</label>
              <input
                type="number"
                min="1"
                max="50"
                required
                value={sosForm.units_needed}
                onChange={(e) => setSosForm({ ...sosForm, units_needed: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Requesting Facility</label>
            <select
              value={sosForm.facility_id}
              onChange={(e) => setSosForm({ ...sosForm, facility_id: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
            >
              {(facilities.length > 0 ? facilities : [{ id: 1, name: 'Regional Trauma Hospital' }]).map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Emergency Callout Message</label>
            <textarea
              rows={3}
              required
              value={sosForm.message}
              onChange={(e) => setSosForm({ ...sosForm, message: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setIsSosOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sosSubmitting}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg disabled:opacity-50"
            >
              {sosSubmitting ? 'Broadcasting...' : 'Send SOS Broadcast'}
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
