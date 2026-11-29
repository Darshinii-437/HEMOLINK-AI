import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, HeartPulse, Send, ShieldAlert, ArrowRight, Zap } from 'lucide-react';
import { api } from '../../services/api';
import EmergencySimulationModal from '../../components/emergency/EmergencySimulationModal';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = ['RBC', 'Whole Blood', 'Platelets', 'Plasma', 'Cryoprecipitate'];
const URGENCIES = ['Routine', 'Urgent', 'Critical'];

export default function EmergencyRequestPage({ isPublicLayout = false }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { facilities: contextFacilities = [], activeFacilityId = null } = useOutletContext() || {};
  const [fallbackFacilities, setFallbackFacilities] = useState([]);
  const facilities = contextFacilities.length > 0 ? contextFacilities : fallbackFacilities;
  const trackBasePath = isPublicLayout ? '/track-emergency' : '/emergency/track';
  const [simModalOpen, setSimModalOpen] = useState(false);

  const initialFacilityId = searchParams.get('facility_id') ? Number(searchParams.get('facility_id')) : (activeFacilityId || '');
  const initialBloodGroup = BLOOD_GROUPS.includes(searchParams.get('blood_group')) ? searchParams.get('blood_group') : 'O-';

  const [formData, setFormData] = useState({
    hospital_id: initialFacilityId,
    blood_group: initialBloodGroup,
    component: 'RBC',
    units_required: 2,
    urgency: 'Critical',
    required_by: '',
    contact_name: 'Dr. Coordinator',
    contact_phone: '+1-555-0100',
    patient_id_anon: '',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successResult, setSuccessResult] = useState(null);

  useEffect(() => {
    if (contextFacilities.length === 0) {
      api.getFacilities()
        .then((data) => {
          const list = Array.isArray(data) ? data : (data?.facilities || []);
          setFallbackFacilities(list);
        })
        .catch((err) => console.error('Failed to load facilities list', err));
    }
  }, [contextFacilities.length]);

  useEffect(() => {
    if (!formData.hospital_id && facilities && facilities.length > 0) {
      setFormData((prev) => ({ ...prev, hospital_id: activeFacilityId || facilities[0].id }));
    }
  }, [facilities, activeFacilityId, formData.hospital_id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'units_required' || name === 'hospital_id' ? (value ? Number(value) : '') : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!formData.hospital_id) {
        throw new Error('Please select a requesting facility.');
      }
      if (formData.units_required <= 0) {
        throw new Error('Units required must be at least 1.');
      }

      const payload = {
        ...formData,
        required_by: formData.required_by ? new Date(formData.required_by).toISOString() : null,
      };

      const result = await api.createEmergencyRequest(payload);
      setSuccessResult(result);
    } catch (err) {
      setError(err.message || 'Failed to submit emergency request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <div className="flex items-center space-x-2 text-red-600 font-semibold text-xs uppercase tracking-wider mb-1">
          <HeartPulse className="w-4 h-4" />
          <span>Emergency Blood Coordination</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Submit Emergency Blood Request
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Broadcast an urgent blood component requisition across the verified hospital and regional blood-bank network.
        </p>
      </div>

      {/* Rapid Auto-Match Dispatch Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-red-950 border border-slate-800 rounded-xl p-4 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center text-white shrink-0 shadow-md">
            <Zap className="w-5 h-5 text-amber-300 fill-current" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white flex items-center space-x-1.5">
              <span>Automated Multi-Factor Emergency Matching & Dispatch</span>
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Execute automated hospital source matching, batch locking, and cold-chain fulfillment for urgent trauma protocols.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSimModalOpen(true)}
          className="inline-flex items-center space-x-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-all shadow-md shadow-red-950/40 shrink-0"
        >
          <Zap className="w-3.5 h-3.5 fill-current" />
          <span>Run Auto-Match Dispatch</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Submission Error</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {successResult ? (
        <div className="bg-white border border-emerald-200 rounded-xl p-6 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Request Successfully Registered</h2>
            <p className="text-sm text-slate-500 mt-1">
              Assigned Tracking Code:{' '}
              <span className="font-mono font-bold text-slate-900 text-base px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                {successResult.request_id}
              </span>
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 max-w-md mx-auto text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Status:</span>
              <span className="font-semibold text-slate-800">{successResult.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Requested:</span>
              <span className="font-semibold text-slate-800">
                {successResult.units_required} Units of {successResult.blood_group} ({successResult.component})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Potential Sources Located:</span>
              <span className="font-semibold text-indigo-600">
                {successResult.potential_sources_found} participating facility records
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400 italic">
            Notice: Potential stock matches are preliminary. Direct confirmation with source facility is mandatory.
          </p>

          <div className="flex justify-center space-x-3 pt-2">
            <button
              onClick={() => setSuccessResult(null)}
              className="px-4 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Submit Another Request
            </button>
            <button
              onClick={() => navigate(`${trackBasePath}/${successResult.request_id}`)}
              className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg shadow-sm flex items-center space-x-1.5 transition-colors"
            >
              <span>Track Live Status</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Requesting Facility */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Requesting Facility *
              </label>
              <select
                name="hospital_id"
                value={formData.hospital_id}
                onChange={handleChange}
                required
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">-- Select Requesting Facility --</option>
                {facilities?.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.facility_type === 'hospital' ? '🏥 ' : '🩸 '}
                    {f.name} ({f.city})
                  </option>
                ))}
              </select>
            </div>

            {/* Urgency Level */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Urgency Level *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {URGENCIES.map((u) => {
                  const isSelected = formData.urgency === u;
                  let colorClass = 'border-slate-200 text-slate-700 hover:bg-slate-50';
                  if (isSelected) {
                    if (u === 'Critical') colorClass = 'border-red-500 bg-red-50 text-red-700 font-bold';
                    else if (u === 'Urgent') colorClass = 'border-amber-500 bg-amber-50 text-amber-700 font-bold';
                    else colorClass = 'border-blue-500 bg-blue-50 text-blue-700 font-bold';
                  }
                  return (
                    <button
                      type="button"
                      key={u}
                      onClick={() => setFormData((p) => ({ ...p, urgency: u }))}
                      className={`py-2 text-xs rounded-lg border text-center transition-all ${colorClass}`}
                    >
                      {u}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Blood Group */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Blood Group *
              </label>
              <select
                name="blood_group"
                value={formData.blood_group}
                onChange={handleChange}
                required
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            {/* Blood Component */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Blood Component *
              </label>
              <select
                name="component"
                value={formData.component}
                onChange={handleChange}
                required
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {COMPONENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Units Required */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Number of Units *
              </label>
              <input
                type="number"
                name="units_required"
                min="1"
                max="50"
                value={formData.units_required}
                onChange={handleChange}
                required
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Required By Date/Time */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Required By (Optional)
              </label>
              <input
                type="datetime-local"
                name="required_by"
                value={formData.required_by}
                onChange={handleChange}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Contact Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Authorized Contact Name *
              </label>
              <input
                type="text"
                name="contact_name"
                value={formData.contact_name}
                onChange={handleChange}
                required
                placeholder="e.g. Dr. Sarah Chen"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Contact Phone */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Emergency Phone / Extension *
              </label>
              <input
                type="text"
                name="contact_phone"
                value={formData.contact_phone}
                onChange={handleChange}
                required
                placeholder="+1-555-0100"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Patient Ref Anonymized */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Anonymized Patient / Case Ref
              </label>
              <input
                type="text"
                name="patient_id_anon"
                value={formData.patient_id_anon}
                onChange={handleChange}
                placeholder="e.g. PT-TR-842 (Do NOT enter patient names)"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Clinical Notes */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Clinical Context & Coordination Notes
              </label>
              <textarea
                name="notes"
                rows="3"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Enter details such as operating room, trauma condition, or crossmatch urgency..."
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              * Validated on client and server. Non-expired stock will be scanned immediately.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-500 disabled:bg-slate-300 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-all flex items-center space-x-2"
            >
              <Send className="w-4 h-4" />
              <span>{loading ? 'Submitting...' : 'Broadcast Emergency Request'}</span>
            </button>
          </div>
        </form>
      )}

      <EmergencySimulationModal
        isOpen={simModalOpen}
        onClose={() => setSimModalOpen(false)}
        trackBasePath={trackBasePath}
      />
    </div>
  );
}
