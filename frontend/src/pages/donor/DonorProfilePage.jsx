import React, { useState, useEffect } from 'react';
import {
  User,
  Droplet,
  Save,
  CheckCircle2,
  AlertCircle,
  Radio,
  Bell,
  MapPin,
  Clock,
  Shield,
} from 'lucide-react';
import { donorService } from '../../services/donorService';
import { useApp } from '../../context/AppContext';

export default function DonorProfilePage() {
  const { user, showToast } = useApp();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    blood_group: 'O+',
    weight_kg: 68,
    is_available: true,
    preferred_radius_km: 25,
    volunteer_network_joined: true,
    notify_email: true,
    notify_sms: true,
    notify_emergency: true,
    city: 'Metro City',
    state: 'State Central',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const data = await donorService.getProfile();
      const p = data?.profile || data || {};
      setProfile(p);
      setFormData({
        blood_group: p.blood_group || user?.blood_group || 'O+',
        weight_kg: p.weight_kg || 68,
        is_available: p.is_available ?? true,
        preferred_radius_km: p.preferred_radius_km || 25,
        volunteer_network_joined: p.volunteer_network_joined ?? true,
        notify_email: p.notify_email ?? true,
        notify_sms: p.notify_sms ?? true,
        notify_emergency: p.notify_emergency ?? true,
        city: p.city || user?.city || 'Metro City',
        state: p.state || user?.state || 'State Central',
      });
    } catch (err) {
      setError(err.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await donorService.updateProfile(formData);
      setProfile(updated?.profile || updated);
      showToast('Donor profile preferences updated successfully!', 'success');
    } catch (err) {
      setError(err.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-slate-300" />
        <p className="text-xs">Loading donor profile & preferences...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center space-x-2">
          <User className="w-6 h-6 text-red-600" />
          <span>Donor Profile & Response Preferences</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Control your active availability, dispatch radius, and emergency alert channels.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Health & Eligibility */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <Droplet className="w-4 h-4 text-red-600" />
            <span>Biological & Eligibility Info</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Blood Group (Confirmed)
              </label>
              <select
                value={formData.blood_group}
                onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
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
                Body Weight (kg)
              </label>
              <input
                type="number"
                min="45"
                max="200"
                value={formData.weight_kg}
                onChange={(e) =>
                  setFormData({ ...formData, weight_kg: parseFloat(e.target.value) || 50 })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <span className="text-[10px] text-slate-400">
                Minimum legal weight for whole blood donation in India is 45 kg.
              </span>
            </div>
          </div>
        </div>

        {/* Emergency Dispatch & Radius Settings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <Radio className="w-4 h-4 text-purple-600" />
            <span>Emergency Alert Radius & Availability</span>
          </h2>

          {/* Availability Switch */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="text-sm font-bold text-slate-800">Active Donor Readiness</p>
              <p className="text-xs text-slate-500">
                Turn off temporarily if you are traveling, recovering, or unable to donate.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_available}
                onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
            </label>
          </div>

          {/* Volunteer network opt-in */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="text-sm font-bold text-slate-800">Fast-Response Emergency Volunteer Network</p>
              <p className="text-xs text-slate-500">
                Authorize hospital coordination teams to send high-urgency notifications during Code-Red trauma cases.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.volunteer_network_joined}
                onChange={(e) =>
                  setFormData({ ...formData, volunteer_network_joined: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600" />
            </label>
          </div>

          {/* Preferred Radius */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>Preferred Emergency Broadcast Distance</span>
              </label>
              <span className="text-xs font-bold text-red-600 font-mono">
                {formData.preferred_radius_km} km
              </span>
            </div>
            <input
              type="range"
              min="2"
              max="50"
              step="1"
              value={formData.preferred_radius_km}
              onChange={(e) =>
                setFormData({ ...formData, preferred_radius_km: parseInt(e.target.value) })
              }
              className="w-full accent-red-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>2 km (Walking/Local)</span>
              <span>15 km (City Center)</span>
              <span>50 km (Regional Metropolitan)</span>
            </div>
          </div>
        </div>

        {/* Notifications & Channels */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <Bell className="w-4 h-4 text-blue-600" />
            <span>Notification Channels</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City / Region
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                State
              </label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            <label className="flex items-center space-x-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.notify_sms}
                onChange={(e) => setFormData({ ...formData, notify_sms: e.target.checked })}
                className="w-4 h-4 text-red-600 rounded"
              />
              <span className="text-xs font-medium text-slate-700">SMS Alerts</span>
            </label>
            <label className="flex items-center space-x-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.notify_email}
                onChange={(e) => setFormData({ ...formData, notify_email: e.target.checked })}
                className="w-4 h-4 text-red-600 rounded"
              />
              <span className="text-xs font-medium text-slate-700">Email Summaries</span>
            </label>
            <label className="flex items-center space-x-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.notify_emergency}
                onChange={(e) => setFormData({ ...formData, notify_emergency: e.target.checked })}
                className="w-4 h-4 text-red-600 rounded"
              />
              <span className="text-xs font-medium text-slate-700">Urgent SOS Alerts</span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Preferences...' : 'Save Profile Preferences'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
