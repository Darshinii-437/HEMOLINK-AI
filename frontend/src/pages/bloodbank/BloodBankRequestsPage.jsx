import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { FileText, CheckCircle2, Clock, AlertTriangle, ArrowRight, RefreshCw, Phone } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { StatusBadge, UrgencyBadge } from '../../components/common/Badge';
import { formatDate } from '../../utils/formatters';
import Modal from '../../components/common/Modal';

export default function BloodBankRequestsPage() {
  const { activeFacilityId, facilities } = useOutletContext();
  const { showToast } = useApp();
  const bloodBankId = activeFacilityId || facilities?.find(f => f.facility_type === 'blood_bank')?.id || 4;

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fulfillment Modal
  const [selectedReq, setSelectedReq] = useState(null);
  const [fulfillUnits, setFulfillUnits] = useState(1);
  const [fulfillNotes, setFulfillNotes] = useState('');
  const [isFulfillOpen, setIsFulfillOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const data = await api.getEmergencyRequests({
        limit: 50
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
  }, [bloodBankId]);

  const handleFulfillSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReq) return;
    setSubmitting(true);
    try {
      await api.updateEmergencyRequestStatus(selectedReq.request_code, {
        new_status: 'Awaiting Hospital Confirmation',
        matched_facility_id: Number(bloodBankId),
        units_fulfilled: Number(fulfillUnits),
        notes: fulfillNotes || `Blood Bank verified stock of ${fulfillUnits} units and prepared dispatch package.`,
        updated_by: 'Blood Bank Dispatcher'
      });
      setIsFulfillOpen(false);
      showToast('Dispatch fulfillment confirmed and hospital notified.', 'success');
      loadRequests();
    } catch (err) {
      showToast(err.message || 'Error updating fulfillment status', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-red-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4" />
            <span>Emergency Fulfillment Queue</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Incoming Hospital Emergency Requests
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluate incoming emergency requisitions, confirm batch availability, and initiate dispatch.
          </p>
        </div>

        <button
          onClick={loadRequests}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
        </button>
      </div>

      {/* Requests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {requests.map((r) => {
          const isPending = ['Submitted', 'Verification Pending', 'Searching', 'Potential Source Found'].includes(r.status);

          return (
            <div
              key={r.id}
              className={`bg-white border rounded-xl p-5 shadow-sm space-y-3 transition-all ${
                r.urgency === 'Critical' ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-sm text-slate-900">{r.request_code}</span>
                    <UrgencyBadge urgency={r.urgency} />
                  </div>
                  <h3 className="font-bold text-xs text-slate-800 mt-1">
                    {r.requesting_facility_name || `Hospital #${r.requesting_facility_id}`}
                  </h3>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400">Component:</span>{' '}
                  <span className="font-bold text-red-600 text-sm">{r.blood_group}</span>{' '}
                  <span className="text-slate-600 font-medium">({r.component})</span>
                </div>
                <div>
                  <span className="text-slate-400">Needed:</span>{' '}
                  <span className="font-bold text-slate-900 text-sm">{r.units_required} Units</span>
                </div>
              </div>

              {r.notes && (
                <p className="text-[11px] text-slate-600 bg-amber-50/60 p-2 rounded border border-amber-200/60">
                  <strong className="text-amber-900">Notes: </strong>{r.notes}
                </p>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{r.contact_name}: {r.contact_phone}</span>
                </div>

                <div className="flex items-center space-x-2">
                  <Link
                    to={`/emergency/track/${r.request_code}`}
                    className="text-xs text-slate-600 hover:text-slate-900 font-medium"
                  >
                    Details
                  </Link>
                  {isPending && (
                    <button
                      onClick={() => {
                        setSelectedReq(r);
                        setFulfillUnits(r.units_required);
                        setIsFulfillOpen(true);
                      }}
                      className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded shadow-2xs transition-colors"
                    >
                      Confirm Stock
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={isFulfillOpen}
        onClose={() => setIsFulfillOpen(false)}
        title="Confirm Blood Stock & Stage Dispatch"
      >
        <form onSubmit={handleFulfillSubmit} className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <p className="font-semibold text-slate-800">
              Request {selectedReq?.request_code} for {selectedReq?.requesting_facility_name}
            </p>
            <p className="text-slate-500 mt-0.5">
              Target Component: <strong>{selectedReq?.blood_group} {selectedReq?.component}</strong>
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Confirmed Units Ready for Dispatch *
            </label>
            <input
              type="number"
              min="1"
              max={selectedReq?.units_required || 10}
              value={fulfillUnits}
              onChange={(e) => setFulfillUnits(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Dispatch & Courier Verification Notes
            </label>
            <input
              type="text"
              placeholder="e.g. Cold-chain box sealed, scheduled courier pickup in 20 mins"
              value={fulfillNotes}
              onChange={(e) => setFulfillNotes(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
            />
          </div>

          <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
            Committing updates status to <strong>Awaiting Hospital Confirmation</strong>. Hospital staff must acknowledge receipt before status is marked as Fulfilled.
          </p>

          <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsFulfillOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg shadow-sm"
            >
              {submitting ? 'Confirming...' : 'Stage for Dispatch'}
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
