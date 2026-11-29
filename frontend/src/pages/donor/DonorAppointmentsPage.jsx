import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Building2,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Droplet,
  X,
} from 'lucide-react';
import { donorService } from '../../services/donorService';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

export default function DonorAppointmentsPage() {
  const { showToast } = useApp();
  const [appointments, setAppointments] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [formData, setFormData] = useState({
    facility_id: 1,
    appointment_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    time_slot: '10:00 - 11:00 AM',
    component: 'Whole Blood',
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [appts, facs] = await Promise.all([
        donorService.getAppointments().catch(() => []),
        api.getFacilities().catch(() => []),
      ]);
      setAppointments(Array.isArray(appts) ? appts : []);
      const facList = Array.isArray(facs) ? facs : (facs?.facilities || []);
      setFacilities(facList);
      if (facList.length > 0) {
        setFormData((prev) => ({ ...prev, facility_id: facList[0].id }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    try {
      await donorService.createAppointment({
        facility_id: parseInt(formData.facility_id),
        appointment_date: formData.appointment_date,
        time_slot: formData.time_slot,
        component: formData.component,
        notes: formData.notes,
      });
      showToast('Donation appointment scheduled successfully!', 'success');
      setShowModal(false);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to schedule appointment.', 'error');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this scheduled appointment?')) return;
    try {
      await donorService.cancelAppointment(id);
      showToast('Appointment cancelled.', 'info');
      setAppointments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      showToast(err.message || 'Could not cancel appointment.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center space-x-2">
            <Calendar className="w-6 h-6 text-red-600" />
            <span>Donation Appointments</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Schedule blood donation sessions at authorized blood banks and hospital collection units.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center space-x-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule New Session</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Appointments List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <Clock className="w-4 h-4 text-red-600" />
            <span>Active & Upcoming Appointments</span>
          </h2>
          <span className="text-xs text-slate-400 font-mono">
            {appointments.length} Total
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-slate-300" />
            <p className="text-xs">Loading appointments...</p>
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Scheduled Appointments</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Book a preferred slot at an authorized blood bank to complete a routine donation without waiting in queues.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow transition-all"
            >
              Book an Appointment Now
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {appointments.map((appt) => (
              <div
                key={appt.id}
                className="p-5 hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold rounded-md">
                      {appt.status || 'SCHEDULED'}
                    </span>
                    <span className="text-sm font-bold text-slate-800">
                      {appt.facility_name}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600">
                    <span className="flex items-center space-x-1 font-semibold text-slate-700">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{appt.appointment_date || appt.scheduled_date}</span>
                    </span>
                    <span className="flex items-center space-x-1 text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{appt.time_slot || appt.scheduled_time_slot}</span>
                    </span>
                    <span className="flex items-center space-x-1 text-red-600 font-medium">
                      <Droplet className="w-3.5 h-3.5" />
                      <span>{appt.component || appt.component_type || 'Whole Blood'}</span>
                    </span>
                  </div>
                  {appt.notes && (
                    <p className="text-[11px] text-slate-400 italic">Notes: "{appt.notes}"</p>
                  )}
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => handleCancel(appt.id)}
                    className="px-3 py-1.5 text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 font-semibold text-xs rounded-lg transition-colors flex items-center space-x-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Schedule Session */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-red-600" />
                <span>Book a Donation Appointment</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAppointment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Authorized Facility
                </label>
                <select
                  required
                  value={formData.facility_id}
                  onChange={(e) => setFormData({ ...formData, facility_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  {facilities.map((fac) => (
                    <option key={fac.id} value={fac.id}>
                      {fac.name} — {fac.city} ({fac.facility_type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Donation Date
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={formData.appointment_date}
                    onChange={(e) =>
                      setFormData({ ...formData, appointment_date: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Time Slot
                  </label>
                  <select
                    value={formData.time_slot}
                    onChange={(e) =>
                      setFormData({ ...formData, time_slot: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="09:00 - 10:00 AM">09:00 - 10:00 AM</option>
                    <option value="10:00 - 11:00 AM">10:00 - 11:00 AM</option>
                    <option value="11:00 - 12:00 PM">11:00 - 12:00 PM</option>
                    <option value="02:00 - 03:00 PM">02:00 - 03:00 PM</option>
                    <option value="03:00 - 04:00 PM">03:00 - 04:00 PM</option>
                    <option value="04:00 - 05:00 PM">04:00 - 05:00 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Donation Component
                </label>
                <select
                  value={formData.component}
                  onChange={(e) =>
                    setFormData({ ...formData, component: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="Whole Blood">Whole Blood (Standard 450 mL)</option>
                  <option value="Platelets">Single Donor Platelets (Apheresis)</option>
                  <option value="Plasma">Fresh Frozen Plasma</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Special Notes / Accessibility Requests (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. First time donor, requires assistance."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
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
                  disabled={bookingLoading}
                  className="px-5 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all"
                >
                  {bookingLoading ? 'Confirming...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
