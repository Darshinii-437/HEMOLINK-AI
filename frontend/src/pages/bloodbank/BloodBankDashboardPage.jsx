import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  Droplet,
  Boxes,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  PlusCircle,
  FileText
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { api } from '../../services/api';
import StatCard from '../../components/common/StatCard';
import { StatusBadge, UrgencyBadge } from '../../components/common/Badge';
import { formatDate } from '../../utils/formatters';

export default function BloodBankDashboardPage() {
  const { activeFacilityId, facilities } = useOutletContext();

  const [summary, setSummary] = useState(null);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [expiryData, setExpiryData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Default to blood bank facility if activeFacilityId is not set
  const bloodBankId = activeFacilityId || facilities?.find(f => f.facility_type === 'blood_bank')?.id || 4;

  const loadData = async () => {
    setLoading(true);
    try {
      const [sumData, reqsData, expData] = await Promise.all([
        api.getInventorySummary(bloodBankId),
        api.getEmergencyRequests({ limit: 6 }),
        api.getExpiryAnalysis(bloodBankId)
      ]);
      setSummary(sumData);
      setIncomingRequests(reqsData);
      setExpiryData(expData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [bloodBankId]);

  const currentFacility = facilities?.find(f => f.id === bloodBankId);

  // Format blood group distribution data for Recharts
  const chartData = summary?.by_blood_group
    ? Object.entries(summary.by_blood_group).map(([bg, count]) => ({
        blood_group: bg,
        units: count,
      }))
    : [];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-red-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Droplet className="w-4 h-4" />
            <span>Blood Bank Depot Operations</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {currentFacility ? currentFacility.name : 'Central Regional Blood Bank'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Component inventory reserves, hospital emergency order dispatch, and batch shelf-life analytics.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadData}
            className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
          </button>
          <Link
            to="/bloodbank/inventory"
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors"
          >
            <Boxes className="w-4 h-4" />
            <span>Manage Blood Batches</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Active Stock"
          value={summary?.total_available_units ?? '--'}
          subtitle="Non-expired available units"
          icon={Droplet}
          color="red"
        />
        <StatCard
          title="Reserved Units"
          value={summary?.total_reserved_units ?? '--'}
          subtitle="Held for hospital dispatch"
          icon={Boxes}
          color="purple"
        />
        <StatCard
          title="Near Expiry (<7d)"
          value={summary?.near_expiry_units ?? '--'}
          subtitle="Priority allocation required"
          icon={Clock}
          color="amber"
          alert={Boolean(summary?.near_expiry_units > 0)}
        />
        <StatCard
          title="Quarantined / Expired"
          value={summary?.total_expired_units ?? '--'}
          subtitle="Excluded from matching"
          icon={AlertTriangle}
          color="red"
        />
      </div>

      {/* Charts & Group Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recharts Bar Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Available Stock by Blood Group
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Eligible available units for transfusion matching</p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
              {summary?.total_available_units || 0} Units Total
            </span>
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="blood_group" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value) => [`${value} Units`, 'Available Stock']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="units" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Component Breakdown Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Component Distribution
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Stored by therapeutic fraction</p>
          </div>

          <div className="space-y-3 pt-2">
            {summary?.by_component && Object.entries(summary.by_component).map(([comp, count]) => (
              <div key={comp} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                <span className="font-semibold text-slate-800">{comp}</span>
                <span className="font-bold text-slate-900 px-2 py-0.5 bg-white rounded border border-slate-200 font-mono">
                  {count} Units
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100">
            <Link
              to="/bloodbank/requests"
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
            >
              <span>View Incoming Hospital Requests</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

      </div>

      {/* Incoming Hospital Emergency Requests */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <FileText className="w-4 h-4 text-red-500" />
              <span>Incoming Emergency Blood Requisitions from Hospitals</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Fulfill or allocate matching blood units for hospital trauma centers
            </p>
          </div>
          <Link
            to="/bloodbank/requests"
            className="text-xs font-semibold text-red-600 hover:text-red-800 flex items-center space-x-1"
          >
            <span>Fulfillment Portal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {incomingRequests.map((req) => (
            <div key={req.id} className="py-3.5 flex items-center justify-between hover:bg-slate-50/70 rounded-lg px-2 -mx-2 transition-colors">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold text-xs text-slate-900">{req.request_code}</span>
                  <StatusBadge status={req.status} />
                  <UrgencyBadge urgency={req.urgency} />
                </div>
                <p className="text-xs text-slate-700">
                  <span className="font-bold text-red-600">{req.blood_group} ({req.component})</span> ·{' '}
                  <strong>{req.units_required} Units</strong> requested by{' '}
                  <span className="text-slate-800 font-medium">{req.requesting_facility_name || 'Hospital'}</span>
                </p>
              </div>

              <div className="flex items-center space-x-3">
                <span className="text-[10px] text-slate-400 hidden sm:inline">{formatDate(req.created_at)}</span>
                <Link
                  to={`/emergency/track/${req.request_code}`}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center space-x-1"
                >
                  <span>Review / Fulfill</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
