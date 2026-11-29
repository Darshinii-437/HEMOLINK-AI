import React, { useState, useEffect } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  X,
  Ticket,
  Search,
  Sparkles,
  ArrowRight,
  Plus
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { campService } from '../../services/campService';
import { formatShortDate } from '../../utils/formatters';

export default function CampsPage() {
  const { t, user, showToast } = useApp();
  const [camps, setCamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter State
  const [citySearch, setCitySearch] = useState('');

  // Registration Modal State
  const [selectedCamp, setSelectedCamp] = useState(null);
  const [regFullName, setRegFullName] = useState(user?.full_name || '');
  const [regEmail, setRegEmail] = useState(user?.email || '');
  const [regPhone, setRegPhone] = useState(user?.phone || '');
  const [regBloodGroup, setRegBloodGroup] = useState(user?.blood_group || 'O+');
  const [regTime, setRegTime] = useState('10:00 AM');
  const [submitting, setSubmitting] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(null);

  // Create Camp Modal (Hospital / Blood Bank / Admin staff)
  const canCreateCamp = ['hospital', 'blood_bank', 'admin'].includes(user?.role);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creatingCamp, setCreatingCamp] = useState(false);
  const [campForm, setCampForm] = useState({
    title: '',
    organizer_name: user?.full_name || '',
    venue_address: '',
    city: user?.city || 'Metro City',
    state: user?.state || 'State Central',
    start_date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    end_date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    time_schedule: '09:00 AM - 05:00 PM',
    contact_phone: user?.phone || '',
    contact_email: user?.email || '',
    target_units: 100,
    description: ''
  });

  const handleCreateCamp = async (e) => {
    e.preventDefault();
    setCreatingCamp(true);
    try {
      await campService.createCamp({
        ...campForm,
        target_units: Number(campForm.target_units)
      });
      showToast('Donation camp published to regional directory!', 'success');
      setIsCreateOpen(false);
      setCampForm((prev) => ({ ...prev, title: '', venue_address: '', description: '' }));
      fetchCamps();
    } catch (err) {
      showToast(err.message || 'Failed to publish donation camp.', 'error');
    } finally {
      setCreatingCamp(false);
    }
  };

  const fetchCamps = () => {
    setLoading(true);
    campService.getCamps()
      .then((data) => {
        setCamps(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load donation camps', err);
        setError('Failed to load scheduled donation camps from server.');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCamps();
  }, []);

  const openRegisterModal = (camp) => {
    setSelectedCamp(camp);
    setRegistrationSuccess(null);
    if (user) {
      setRegFullName(user.full_name || '');
      setRegEmail(user.email || '');
      setRegPhone(user.phone || '');
      setRegBloodGroup(user.blood_group || 'O+');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!regFullName || !regEmail || !regPhone || !regBloodGroup) {
      showToast('Please fill all required registration fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await campService.registerForCamp(selectedCamp.id, {
        full_name: regFullName,
        email: regEmail,
        phone: regPhone,
        blood_group: regBloodGroup,
        preferred_time: regTime,
        donor_id: user?.id || null,
      });

      setRegistrationSuccess(res);
      showToast(res.message, res.status === 'already_registered' ? 'info' : 'success');
      fetchCamps(); // Refresh registered counts
    } catch (err) {
      showToast(err.message || 'Registration failed. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCamps = camps.filter((c) => {
    if (!citySearch) return true;
    return (
      c.city.toLowerCase().includes(citySearch.toLowerCase()) ||
      c.title.toLowerCase().includes(citySearch.toLowerCase()) ||
      c.organizer_name.toLowerCase().includes(citySearch.toLowerCase())
    );
  });

  const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
  const timeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-100 text-rose-700 border border-rose-200">
            <Calendar className="w-3 h-3 text-rose-600" />
            <span>Community Blood Drives</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('camps_title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {t('camps_subtitle')}
          </p>
        </div>

        {/* Search & Organize Actions */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex-1 md:w-64 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by city or camp title..."
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 shadow-xs"
            />
          </div>
          {canCreateCamp && (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Organize Drive</span>
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
          <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500">Loading verified community blood drives...</p>
        </div>
      )}

      {error && !loading && (
        <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
          <p className="text-xs font-bold text-red-800">{error}</p>
        </div>
      )}

      {/* Camps Cards Grid */}
      {!loading && !error && filteredCamps.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCamps.map((camp) => {
            const progressPct = Math.min(100, Math.round((camp.registered_count / camp.target_units) * 100));

            return (
              <div
                key={camp.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  
                  {/* Date Badge */}
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-bold font-mono border border-red-100">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatShortDate(camp.start_date)} - {formatShortDate(camp.end_date)}</span>
                    </span>

                    <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                      {camp.time_schedule}
                    </span>
                  </div>

                  {/* Title & Organizer */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {camp.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Organized by: <strong className="text-slate-700">{camp.organizer_name}</strong>
                    </p>
                  </div>

                  {/* Venue & Location */}
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1 text-xs text-slate-600">
                    <p className="flex items-start space-x-1.5">
                      <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <span>{camp.venue_address}, <strong>{camp.city}</strong></span>
                    </p>
                  </div>

                  {/* Progress Bar (Units Goal) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">
                        Registered: <strong className="text-slate-800 font-mono">{camp.registered_count} Donors</strong>
                      </span>
                      <span className="text-slate-500">
                        Target: <strong className="text-slate-800 font-mono">{camp.target_units} Units</strong>
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-red-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Description */}
                  {camp.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {camp.description}
                    </p>
                  )}

                  {/* Contact Info */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center space-x-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{camp.contact_phone}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <span>{camp.contact_email}</span>
                    </span>
                  </div>

                </div>

                {/* Register Action Button */}
                <button
                  type="button"
                  onClick={() => openRegisterModal(camp)}
                  className="w-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-all shadow-xs"
                >
                  <Ticket className="w-4 h-4" />
                  <span>{t('btn_register_camp')}</span>
                </button>

              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredCamps.length === 0 && (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl p-8 space-y-3">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Camps Located</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No active donation camps found matching your search. Check back soon or register as an emergency donor.
          </p>
        </div>
      )}

      {/* Interactive Camp Registration Modal */}
      {selectedCamp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-600 bg-red-50 px-2 py-0.5 rounded">
                  Camp Registration
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {selectedCamp.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCamp(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* If Registration Successful */}
            {registrationSuccess ? (
              <div className="space-y-4 text-center py-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    Registration Confirmed!
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    {registrationSuccess.message}
                  </p>
                </div>

                {/* Digital Pass Card */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left space-y-2 font-mono text-xs">
                  <div className="flex justify-between border-b pb-2 border-slate-200">
                    <span className="text-slate-500">Pass Code:</span>
                    <strong className="text-red-600 font-extrabold">
                      {registrationSuccess.registration?.registration_code}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Attendee:</span>
                    <span>{registrationSuccess.registration?.full_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Blood Group:</span>
                    <strong className="text-slate-900">{registrationSuccess.registration?.blood_group}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Venue:</span>
                    <span className="truncate max-w-[200px]">{selectedCamp.venue_address}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Date:</span>
                    <span>{formatShortDate(selectedCamp.start_date)} ({registrationSuccess.registration?.preferred_time})</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCamp(null)}
                  className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              /* Registration Form */
              <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@email.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91-98401-00000"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Blood Group *
                    </label>
                    <select
                      value={regBloodGroup}
                      onChange={(e) => setRegBloodGroup(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      {bloodGroups.map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Preferred Slot
                    </label>
                    <select
                      value={regTime}
                      onChange={(e) => setRegTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      {timeSlots.map((ts) => (
                        <option key={ts} value={ts}>{ts}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Donor preparation notice */}
                <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 leading-relaxed">
                  💡 <strong>Preparation Tip:</strong> Have a light meal and drink plenty of water prior to donating. Bring government photo ID.
                </div>

                <div className="pt-2 flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCamp(null)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl shadow-xs disabled:opacity-50"
                  >
                    {submitting ? 'Confirming...' : 'Confirm Registration'}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      {/* Organize Blood Drive Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Organize Community Blood Drive</h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCamp} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Camp Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={campForm.title}
                  onChange={(e) => setCampForm({ ...campForm, title: e.target.value })}
                  placeholder="e.g. Regional Trauma Center Blood Drive"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Organizer *</label>
                  <input
                    type="text"
                    required
                    value={campForm.organizer_name}
                    onChange={(e) => setCampForm({ ...campForm, organizer_name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={campForm.city}
                    onChange={(e) => setCampForm({ ...campForm, city: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Venue Address *</label>
                <input
                  type="text"
                  required
                  value={campForm.venue_address}
                  onChange={(e) => setCampForm({ ...campForm, venue_address: e.target.value })}
                  placeholder="Street, hall, or hospital wing"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={campForm.start_date}
                    onChange={(e) => setCampForm({ ...campForm, start_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={campForm.end_date}
                    onChange={(e) => setCampForm({ ...campForm, end_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Units</label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={campForm.target_units}
                    onChange={(e) => setCampForm({ ...campForm, target_units: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={campForm.contact_phone}
                    onChange={(e) => setCampForm({ ...campForm, contact_phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Email *</label>
                  <input
                    type="email"
                    required
                    value={campForm.contact_email}
                    onChange={(e) => setCampForm({ ...campForm, contact_email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCamp}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl disabled:opacity-50"
                >
                  {creatingCamp ? 'Publishing...' : 'Publish Drive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
