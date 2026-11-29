import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Radio,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Send,
  Building2,
  Droplet,
  Filter,
} from 'lucide-react';
import { donorService } from '../../services/donorService';
import { useApp } from '../../context/AppContext';

export default function DonorEmergencyAlertsPage() {
  const { user, showToast } = useApp();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [etaInput, setEtaInput] = useState({});

  useEffect(() => {
    fetchAlerts();
  }, [selectedGroup]);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const data = await donorService.getAlerts(selectedGroup || undefined);
      setAlerts(data || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch emergency broadcasts.');
    } finally {
      setLoading(false);
    }
  };

  const handleResponse = async (alertId, responseStatus) => {
    setActionLoading(alertId);
    const isAccepted = responseStatus.toUpperCase() === 'ACCEPTED';
    const eta = etaInput[alertId] ? parseInt(etaInput[alertId]) : 30;
    try {
      await donorService.respondToAlert(alertId, {
        response_status: isAccepted ? 'Accepted' : 'Declined',
        eta_minutes: isAccepted ? eta : null,
        notes: isAccepted ? `Committed to arrive in ~${eta} mins` : 'Declined',
      });
      showToast(
        isAccepted
          ? `Dispatched! Hospital notified of your ETA: ${eta} minutes.`
          : 'Response recorded. You will be kept on standby for other calls.',
        isAccepted ? 'success' : 'info'
      );
      await fetchAlerts();
    } catch (err) {
      showToast(err.message || 'Failed to record alert response.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-800 rounded-2xl p-6 text-white shadow-md">
        <div className="flex items-center space-x-2 text-red-200 text-xs font-semibold uppercase tracking-wider mb-1">
          <Radio className="w-4 h-4 animate-pulse" />
          <span>Real-time SOS Dispatch Feed</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold">Emergency Blood Alerts</h1>
        <p className="text-red-100 text-sm mt-1 max-w-xl">
          Hospital intensive care units and trauma rooms post urgent requirements here when local inventory dips into critical shortage.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-700">Filter by Blood Group:</span>
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <option value="">All Groups ({alerts.length})</option>
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-400 font-mono">
          Auto-synced with Regional Dispatcher
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Broadcast Cards */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-slate-300" />
          <p className="text-xs">Scanning regional hospital alert frequencies...</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Active Emergency Calls</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            All hospital ICU units currently have sufficient supplies for this filter. Stand by for instant notifications.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="bg-white rounded-2xl border-l-4 border-red-600 p-6 shadow-xs border-r border-y border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-red-100 text-red-700 font-black text-xs rounded-md">
                    {alert.urgency || alert.urgency_level || 'CRITICAL'}
                  </span>
                  <span className="text-lg font-black text-slate-800 flex items-center space-x-1">
                    <Droplet className="w-5 h-5 text-red-600 inline" />
                    <span>Needed: {alert.blood_group}</span>
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md">
                    {alert.component || 'Whole Blood'}
                  </span>
                  <span className="text-xs font-mono font-bold text-red-600">
                    ({alert.units_needed} Units Required)
                  </span>
                </div>

                <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="flex items-center space-x-1 font-bold text-slate-800">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <span>{alert.hospital_name || alert.facility_name}</span>
                  </span>
                  <span className="flex items-center space-x-1 text-slate-500">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>Distance: {alert.distance_km || 3.5} km</span>
                  </span>
                  <span className="flex items-center space-x-1 text-slate-400">
                    <Clock className="w-4 h-4" />
                    <span>{alert.my_response ? `Responded: ${alert.my_response.response_status}` : 'Active Broadcast'}</span>
                  </span>
                </div>

                {(alert.message || alert.notes) && (
                  <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100 italic">
                    "{alert.message || alert.notes}"
                  </p>
                )}
              </div>

              {/* Action Response Controls */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 shrink-0 lg:w-72">
                {alert.my_response ? (
                  <div className={`p-3 rounded-xl text-center space-y-1 border ${
                    alert.my_response.response_status === 'Accepted'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}>
                    <p className="text-xs font-extrabold">
                      {alert.my_response.response_status === 'Accepted'
                        ? `✓ Dispatched (ETA ${alert.my_response.eta_minutes || 30} mins)`
                        : 'Response Recorded: Declined'}
                    </p>
                    <p className="text-[10px] opacity-80">
                      Coordinating hospital has received your status.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Your Estimated Arrival:</span>
                      <div className="flex items-center space-x-1">
                        <input
                          type="number"
                          min="10"
                          max="180"
                          value={etaInput[alert.id] || 30}
                          onChange={(e) =>
                            setEtaInput({ ...etaInput, [alert.id]: e.target.value })
                          }
                          className="w-14 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-center text-xs font-bold text-slate-800"
                        />
                        <span className="text-[10px] text-slate-400">mins</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleResponse(alert.id, 'ACCEPTED')}
                        disabled={actionLoading === alert.id}
                        className="py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg shadow-xs transition-colors flex items-center justify-center space-x-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>I Can Donate</span>
                      </button>
                      <button
                        onClick={() => handleResponse(alert.id, 'DECLINED')}
                        disabled={actionLoading === alert.id}
                        className="py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs rounded-lg transition-colors flex items-center justify-center space-x-1"
                      >
                        <XCircle className="w-3.5 h-3.5 text-slate-500" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
