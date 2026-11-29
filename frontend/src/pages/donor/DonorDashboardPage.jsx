import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Droplet,
  Calendar,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ArrowRight,
  User,
  Radio,
  CheckCircle2,
  XCircle,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { donorService } from '../../services/donorService';
import { useApp } from '../../context/AppContext';

export default function DonorDashboardPage() {
  const { user, showToast } = useApp();
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Load profile, appointments, alerts concurrently
      const [profileRes, apptsRes] = await Promise.all([
        donorService.getProfile().catch(() => null),
        donorService.getAppointments().catch(() => []),
      ]);

      const prof = profileRes?.profile || profileRes;
      setProfile(prof);
      setAppointments(Array.isArray(apptsRes) ? apptsRes : []);

      const bloodGroup = prof?.blood_group || user?.blood_group;
      const alertsRes = await donorService.getAlerts(bloodGroup).catch(() => []);
      setAlerts(Array.isArray(alertsRes) ? alertsRes : []);
    } catch (err) {
      setError(err.message || 'Failed to load donor dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const handleAlertResponse = async (alertId, responseStatus) => {
    setActionLoading(alertId);
    const isAccepted = responseStatus.toUpperCase() === 'ACCEPTED';
    try {
      await donorService.respondToAlert(alertId, {
        response_status: isAccepted ? 'Accepted' : 'Declined',
        eta_minutes: isAccepted ? 30 : null,
        notes: isAccepted ? 'Available to donate immediately' : 'Currently unavailable',
      });
      showToast(
        isAccepted
          ? 'Emergency request accepted! The coordination team has been notified.'
          : 'Alert response recorded.',
        isAccepted ? 'success' : 'info'
      );
      // Refresh alerts
      const bloodGroup = profile?.blood_group || user?.blood_group;
      const updated = await donorService.getAlerts(bloodGroup);
      setAlerts(Array.isArray(updated) ? updated : []);
    } catch (err) {
      showToast(err.message || 'Failed to record response.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const calculateDaysUntilEligible = (lastDateStr) => {
    if (!lastDateStr) return 0;
    const lastDate = new Date(lastDateStr);
    const eligibleDate = new Date(lastDate.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days interval
    const today = new Date();
    const diffTime = eligibleDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const daysUntil = profile?.last_donation_date
    ? calculateDaysUntilEligible(profile.last_donation_date)
    : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-red-200 text-xs font-semibold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Hemo Link Donor Portal</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold">
              Welcome back, {user?.full_name || profile?.user_name || 'Generous Donor'}!
            </h1>
            <p className="text-red-100 text-sm mt-1 max-w-xl">
              Your donations directly power emergency hospital transfusions and rapid response across the regional network.
            </p>
          </div>
          <div className="flex items-center space-x-3 shrink-0">
            <Link
              to="/donor/appointments"
              className="px-4 py-2.5 bg-white text-red-700 font-bold text-xs rounded-xl shadow hover:bg-red-50 transition-all flex items-center space-x-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Appointment</span>
            </Link>
            <Link
              to="/donor/emergency-alerts"
              className="px-4 py-2.5 bg-red-800/80 hover:bg-red-800 text-white font-bold text-xs rounded-xl border border-red-500/40 transition-all flex items-center space-x-2"
            >
              <Radio className="w-4 h-4" />
              <span>SOS Broadcasts ({alerts.length})</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Blood Group</span>
            <Droplet className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {profile?.blood_group || user?.blood_group || 'O+'}
          </div>
          <span className="text-[10px] text-slate-400">Universal compatibility profile</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Total Donations</span>
            <Heart className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {profile?.total_donations ?? 0}
          </div>
          <span className="text-[10px] text-emerald-600 font-medium">
            Estimated {(profile?.total_donations ?? 0) * 3} lives saved
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Eligibility Status</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-lg font-black text-slate-800">
            {daysUntil === 0 ? (
              <span className="text-emerald-600">Eligible Now</span>
            ) : (
              <span className="text-amber-600">In {daysUntil} Days</span>
            )}
          </div>
          <span className="text-[10px] text-slate-400">
            {profile?.last_donation_date ? `Last: ${profile.last_donation_date}` : 'Ready for next unit'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Active Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {alerts.length}
          </div>
          <span className="text-[10px] text-slate-400">Within your preferred radius</span>
        </div>
      </div>

      {/* Main Grid: Urgent Alerts & Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Emergency Alerts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <span className="w-2.5 h-2.5 bg-red-600 rounded-full animate-pulse" />
              <span>Urgent Emergency Requests Near You</span>
            </h2>
            <Link to="/donor/emergency-alerts" className="text-xs text-red-600 hover:text-red-700 font-bold">
              View All ({alerts.length}) →
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
              <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
              <p className="text-xs">Scanning regional emergency broadcasts...</p>
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No Critical Shortages Nearby</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                All regional hospital inventory thresholds are currently met for your blood group. You will receive an immediate SMS/notification when an urgent call arises.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className="bg-white border-l-4 border-red-600 rounded-xl p-4 shadow-xs border-r border-y border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[10px] font-extrabold rounded-md">
                        {alert.urgency || alert.urgency_level || 'CRITICAL'}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        Needed: {alert.blood_group} ({alert.component || 'Whole Blood'})
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {alert.units_needed} Unit(s)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium flex items-center space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{alert.hospital_name || alert.facility_name || 'Regional Medical Center'}</span>
                      <span className="text-slate-400">({alert.distance_km || 4.2} km away)</span>
                    </p>
                    {(alert.message || alert.notes) && (
                      <p className="text-[11px] text-slate-500 italic">"{alert.message || alert.notes}"</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    {alert.my_response ? (
                      <span className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        alert.my_response.response_status === 'Accepted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {alert.my_response.response_status === 'Accepted'
                          ? `✓ Accepted (ETA ${alert.my_response.eta_minutes || 30}m)`
                          : 'Declined'}
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => handleAlertResponse(alert.id, 'ACCEPTED')}
                          disabled={actionLoading === alert.id}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg shadow-xs transition-colors flex items-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>I Can Donate</span>
                        </button>
                        <button
                          onClick={() => handleAlertResponse(alert.id, 'DECLINED')}
                          disabled={actionLoading === alert.id}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium text-xs rounded-lg transition-colors flex items-center space-x-1"
                        >
                          <XCircle className="w-3.5 h-3.5 text-slate-400" />
                          <span>Decline</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Links Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            <Link
              to="/camps"
              className="p-3 bg-white hover:bg-red-50/50 rounded-xl border border-slate-200 transition-all flex items-center space-x-3 group"
            >
              <div className="w-8 h-8 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Donation Camps</p>
                <p className="text-[10px] text-slate-400">Join upcoming community drives</p>
              </div>
            </Link>

            <Link
              to="/donor/emergency-network"
              className="p-3 bg-white hover:bg-purple-50/50 rounded-xl border border-slate-200 transition-all flex items-center space-x-3 group"
            >
              <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">SOS Volunteer Network</p>
                <p className="text-[10px] text-slate-400">Configure alert radius & dispatch</p>
              </div>
            </Link>

            <Link
              to="/organ/donate"
              className="p-3 bg-white hover:bg-emerald-50/50 rounded-xl border border-slate-200 transition-all flex items-center space-x-3 group"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Heart className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Organ Pledge</p>
                <p className="text-[10px] text-slate-400">Official NOTTO registry pathway</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Right Column: Appointments & Quick Profile */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>Scheduled Appointments</span>
              </h2>
              <Link to="/donor/appointments" className="text-[11px] text-red-600 hover:underline font-bold">
                Manage
              </Link>
            </div>

            {appointments.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <Clock className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">No scheduled appointments.</p>
                <Link
                  to="/donor/appointments"
                  className="inline-block text-xs text-red-600 font-bold hover:underline"
                >
                  Schedule your next donation →
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {appointments.slice(0, 2).map((appt) => (
                  <div key={appt.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>{appt.facility_name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded font-mono">
                        {appt.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      📅 {appt.appointment_date || appt.scheduled_date} at {appt.time_slot || appt.scheduled_time_slot}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Component: {appt.component || appt.component_type || 'Whole Blood'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Profile Summary */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span>Donor Status</span>
              </h3>
              <Link to="/donor/profile" className="text-[11px] text-red-600 hover:underline font-bold">
                Edit
              </Link>
            </div>

            <div className="text-xs space-y-2 text-slate-600">
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Availability:</span>
                <span className="font-semibold text-emerald-600">
                  {profile?.is_available ? '● Active on Call' : '○ Temporarily Paused'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Alert Radius:</span>
                <span className="font-semibold text-slate-800">
                  {profile?.preferred_radius_km || 15} km
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Emergency Network:</span>
                <span className="font-semibold text-slate-800">
                  {profile?.volunteer_network_joined ? 'Enrolled' : 'Not Enrolled'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-400">Contact Channel:</span>
                <span className="font-semibold text-slate-800">
                  {profile?.notify_sms ? 'SMS & Email' : 'Email Only'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
