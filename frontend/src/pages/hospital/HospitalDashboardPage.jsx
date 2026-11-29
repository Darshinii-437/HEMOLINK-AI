import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  Building2,
  Droplet,
  AlertTriangle,
  Clock,
  Activity,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  PlusCircle,
  FileText
} from 'lucide-react';
import { api } from '../../services/api';
import StatCard from '../../components/common/StatCard';
import { StatusBadge, UrgencyBadge } from '../../components/common/Badge';
import { formatDate } from '../../utils/formatters';

export default function HospitalDashboardPage() {
  const { activeFacilityId, facilities } = useOutletContext();

  const [summary, setSummary] = useState(null);
  const [activeRequests, setActiveRequests] = useState([]);
  const [networkPreview, setNetworkPreview] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [sumData, reqsData, netData] = await Promise.all([
        api.getInventorySummary(activeFacilityId),
        api.getEmergencyRequests({
          facility_id: activeFacilityId || undefined,
          limit: 6
        }),
        api.getHospitalNetwork()
      ]);
      setSummary(sumData);
      setActiveRequests(reqsData);
      setNetworkPreview(netData.facilities?.slice(0, 4) || []);
    } catch (err) {
      console.error('Error loading dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [activeFacilityId]);

  const activeFacilityObj = facilities?.find((f) => f.id === activeFacilityId);

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Building2 className="w-4 h-4" />
            <span>Clinical Operations Center</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {activeFacilityObj ? activeFacilityObj.name : 'Hospital Regional Dashboard'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time blood stock monitoring, active emergency requisitions, and regional network status.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadDashboardData}
            className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs transition-colors"
            title="Refresh Dashboard"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
          </button>
          <Link
            to="/emergency/request"
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Emergency Request</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Available Units"
          value={summary?.total_available_units ?? '--'}
          subtitle="Non-expired unreserved stock"
          icon={Droplet}
          color="blue"
        />
        <StatCard
          title="Reserved Units"
          value={summary?.total_reserved_units ?? '--'}
          subtitle="Committed for operations"
          icon={Activity}
          color="purple"
        />
        <StatCard
          title="Near-Expiry (<7d)"
          value={summary?.near_expiry_units ?? '--'}
          subtitle="Requires priority dispatch"
          icon={Clock}
          color="amber"
          alert={Boolean(summary?.near_expiry_units > 0)}
        />
        <StatCard
          title="Expired Units"
          value={summary?.total_expired_units ?? '--'}
          subtitle="Quarantined from matching"
          icon={AlertTriangle}
          color="red"
        />
      </div>

      {/* Alert Banners (if any low stock or near expiry) */}
      {summary?.low_stock_alerts?.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-2">
          <div className="flex items-center space-x-2 text-amber-800 font-bold uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Low-Stock Inventory Warning (&lt; 10 units)</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {summary.low_stock_alerts.map((al, i) => (
              <span
                key={i}
                className="px-2.5 py-1 bg-white border border-amber-300 rounded font-semibold text-amber-900 shadow-2xs"
              >
                Group {al.blood_group}: {al.units} Units Left
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Two Column Layout: Active Requests & Network Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Active Emergency Requests (2 cols) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <FileText className="w-4 h-4 text-red-500" />
                <span>Active Emergency Requisitions</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Live emergency status across facilities</p>
            </div>
            <Link
              to="/hospital/requests"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {activeRequests.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No active emergency requests found.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeRequests.map((req) => (
                <div key={req.id} className="py-3 flex items-center justify-between hover:bg-slate-50/60 rounded-lg px-2 -mx-2 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <Link
                        to={`/emergency/track/${req.request_code}`}
                        className="font-mono font-bold text-xs text-blue-600 hover:underline"
                      >
                        {req.request_code}
                      </Link>
                      <StatusBadge status={req.status} />
                      <UrgencyBadge urgency={req.urgency} />
                    </div>
                    <p className="text-xs text-slate-700">
                      <strong>{req.units_required} Units</strong> of {req.blood_group} ({req.component}) ·{' '}
                      <span className="text-slate-500">{req.requesting_facility_name || 'Regional Hospital'}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">{formatDate(req.created_at)}</span>
                    <Link
                      to={`/emergency/track/${req.request_code}`}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center mt-1"
                    >
                      Track <ArrowRight className="w-3 h-3 ml-0.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hospital Network Snapshot (1 col) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Network Snapshot
            </h2>
            <Link
              to="/hospital/network"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
            >
              <span>Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {networkPreview.map((fac) => (
              <div key={fac.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
                <div className="flex items-start justify-between">
                  <h3 className="text-xs font-bold text-slate-900">{fac.name}</h3>
                  {fac.is_verified && (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" title="Verified" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 capitalize">
                  {fac.facility_type.replace('_', ' ')} · {fac.city}
                </p>
                <div className="flex justify-between items-center text-[10px] pt-1 border-t border-slate-200/60 text-slate-600">
                  <span>Available: <strong>{fac.total_available_units} units</strong></span>
                  <span>Contact: {fac.contact_phone}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Link
              to="/emergency/compatibility"
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
            >
              <span>Launch Compatibility Assist</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

      </div>

    </div>
  );
}
