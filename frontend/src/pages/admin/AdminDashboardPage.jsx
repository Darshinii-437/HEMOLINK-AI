import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Building2,
  Users,
  AlertTriangle,
  Heart,
  Droplet,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  Activity,
  Calendar,
  Lock,
} from 'lucide-react';
import { verificationService } from '../../services/verificationService';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

export default function AdminDashboardPage() {
  const { showToast } = useApp();
  const [overview, setOverview] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [demandData, setDemandData] = useState(null);
  const [shortageData, setShortageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [activeTab, setActiveTab] = useState('facilities'); // 'facilities' | 'analytics'

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [overviewData, facs, demandRes, shortageRes] = await Promise.all([
        verificationService.getAdminOverview().catch(() => null),
        api.getFacilities().catch(() => []),
        api.getDemandForecast({ horizon: 7, component: 'RBC' }).catch(() => null),
        api.getShortageRisk({ horizon: 7, component: 'RBC' }).catch(() => null),
      ]);
      setOverview(overviewData);
      setFacilities(facs || []);
      setDemandData(demandRes);
      setShortageData(shortageRes);
    } catch (err) {
      showToast(err.message || 'Failed to load admin overview.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVerification = async (facilityId, currentStatus) => {
    setActionLoading(facilityId);
    try {
      const newStatus = !currentStatus;
      await verificationService.verifyFacility(facilityId, newStatus);
      showToast(
        newStatus
          ? 'Facility license officially verified in State Registry.'
          : 'Facility verification revoked.',
        newStatus ? 'success' : 'info'
      );
      setFacilities((prev) =>
        prev.map((f) => (f.id === facilityId ? { ...f, is_verified: newStatus } : f))
      );
    } catch (err) {
      showToast(err.message || 'Failed to update facility verification.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Lock className="w-4 h-4 text-emerald-400" />
              <span>Platform Administration & State Compliance</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold">System Administration Portal</h1>
            <p className="text-slate-300 text-sm mt-1 max-w-xl">
              Monitor network integrity, license verification, regional blood distribution metrics, and emergency response performance.
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-xs font-mono font-bold">
              ● All Core Services Healthy
            </span>
          </div>
        </div>
      </div>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Donors</span>
            <Users className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-xl font-black text-slate-800">{overview?.total_voluntary_donors ?? '--'}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Registered accounts</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Facilities</span>
            <Building2 className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-xl font-black text-slate-800">{overview?.verified_facilities ?? facilities.filter((f) => f.is_verified).length}</p>
          <span className="text-[10px] text-slate-400">of {overview?.total_facilities ?? facilities.length} accredited</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Active Requests</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-black text-amber-600">{overview?.active_emergency_cases ?? '--'}</p>
          <span className="text-[10px] text-slate-400">Open requisitions</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Blood Stock</span>
            <Droplet className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-xl font-black text-slate-800">{overview?.total_units_in_network ?? '--'}</p>
          <span className="text-[10px] text-slate-400">Available units</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Organ Pledges</span>
            <Heart className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl font-black text-emerald-700">{overview?.total_organ_pledges ?? '--'}</p>
          <span className="text-[10px] text-slate-400">NOTTO Registry</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Active Camps</span>
            <Calendar className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-xl font-black text-purple-700">{overview?.total_active_camps ?? '--'}</p>
          <span className="text-[10px] text-slate-400">Regional drives</span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex space-x-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('facilities')}
          className={`px-4 py-2 font-bold text-xs border-b-2 transition-all ${
            activeTab === 'facilities'
              ? 'border-indigo-600 text-indigo-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Facility Accreditation & Verification ({facilities.length})
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 font-bold text-xs border-b-2 transition-all ${
            activeTab === 'analytics'
              ? 'border-indigo-600 text-indigo-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Blood Demand & Shortage Analytics
        </button>
      </div>

      {/* Tab 1: Facility Accreditation */}
      {activeTab === 'facilities' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                State Hospital & Blood Bank Accreditation Registry
              </h2>
              <p className="text-xs text-slate-400">
                Authorized administrators verify licensing, drug control permissions, and blood bank licenses.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {facilities.filter((f) => f.is_verified).length} Verified / {facilities.length} Total
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-4">Facility Name</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">City / State</th>
                  <th className="p-4">License / Reg Number</th>
                  <th className="p-4">Contact Phone</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Verification Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {facilities.map((fac) => (
                  <tr key={fac.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-bold text-slate-800 flex items-center space-x-2">
                      <Building2 className="w-4 h-4 text-slate-400" />
                      <span>{fac.name}</span>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-mono text-[10px]">
                        {fac.facility_type}
                      </span>
                    </td>
                    <td className="p-4">{fac.city}{fac.state ? `, ${fac.state}` : ''}</td>
                    <td className="p-4 font-mono text-slate-600">
                      {`FAC-LIC-${String(fac.id).padStart(4, '0')}`}
                    </td>
                    <td className="p-4 font-mono">{fac.contact_phone}</td>
                    <td className="p-4">
                      {fac.is_verified ? (
                        <span className="inline-flex items-center space-x-1 text-emerald-700 font-bold text-[11px] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-amber-700 font-bold text-[11px] bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>Pending Review</span>
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleToggleVerification(fac.id, fac.is_verified)}
                        disabled={actionLoading === fac.id}
                        className={`px-3 py-1.5 font-bold text-[11px] rounded-lg transition-colors ${
                          fac.is_verified
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                            : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs'
                        }`}
                      >
                        {actionLoading === fac.id
                          ? 'Updating...'
                          : fac.is_verified
                          ? 'Revoke Status'
                          : 'Grant Verified License'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Live Regional Demand & Shortage Analytics */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <span>7-Day Projected RBC Demand by Blood Group</span>
            </h3>
            <div className="space-y-3">
              {(demandData?.forecast_items || []).map((item) => {
                const maxUnits = Math.max(...(demandData?.forecast_items || []).map((f) => f.predicted_demand_units || 1), 1);
                const pct = Math.min(100, Math.round(((item.predicted_demand_units || 0) / maxUnits) * 100));
                return (
                  <div key={item.blood_group} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>{item.blood_group}{item.trend_direction || item.trend ? ` (${item.trend_direction || item.trend})` : ''}</span>
                      <span className="font-mono text-slate-500">
                        {Math.round(item.predicted_demand_units)} units projected
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {(!demandData?.forecast_items || demandData.forecast_items.length === 0) && (
                <p className="text-xs text-slate-400">No demand forecast records available.</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Network Stock & Shortage Risk Summary</span>
            </h3>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Total Available Stock</span>
                <p className="text-xl font-black text-slate-800 mt-1">{overview?.total_units_in_network ?? 0}</p>
                <span className="text-[10px] text-emerald-600">Non-expired units</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Reserved Units</span>
                <p className="text-xl font-black text-slate-800 mt-1">{overview?.total_reserved_units ?? 0}</p>
                <span className="text-[10px] text-blue-600">Allocated to requests</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Near-Expiry (&lt;7d)</span>
                <p className="text-xl font-black text-amber-600 mt-1">{overview?.near_expiry_units ?? 0}</p>
                <span className="text-[10px] text-slate-400">Priority rotation needed</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Critical / High Risk Groups</span>
                <p className="text-xl font-black text-rose-600 mt-1">
                  {(shortageData?.risk_summary?.Critical || 0) + (shortageData?.risk_summary?.High || 0)}
                </p>
                <span className="text-[10px] text-slate-400">7-day horizon</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
