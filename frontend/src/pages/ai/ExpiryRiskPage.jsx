import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Clock, AlertTriangle, ShieldAlert, CheckCircle2, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { formatShortDate } from '../../utils/formatters';

export default function ExpiryRiskPage() {
  const { activeFacilityId } = useOutletContext();
  const [expiryData, setExpiryData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getExpiryAnalysis(activeFacilityId || undefined);
      setExpiryData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeFacilityId]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-rose-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Clock className="w-4 h-4" />
            <span>Cold-Chain Quality Assurance</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Inventory Expiry Risk Monitor
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Deterministic First-Expired-First-Out (FEFO) audit to identify urgent batches nearing shelf-life expiration.
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-rose-500' : ''}`} />
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Total Units Evaluated</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{expiryData?.total_units_evaluated ?? '--'}</p>
        </div>
        <div className="bg-white border border-red-200 rounded-xl p-4 shadow-sm bg-red-50/20">
          <p className="text-xs font-semibold text-red-600 uppercase">Expired (Quarantined)</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{expiryData?.expired_units ?? '--'}</p>
        </div>
        <div className="bg-white border border-amber-200 rounded-xl p-4 shadow-sm bg-amber-50/20">
          <p className="text-xs font-semibold text-amber-600 uppercase">Urgent Near-Expiry (&lt;7d)</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{expiryData?.near_expiry_units_7d ?? '--'}</p>
        </div>
        <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-sm bg-emerald-50/20">
          <p className="text-xs font-semibold text-emerald-600 uppercase">Safe Shelf-Life (&gt;14d)</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{expiryData?.safe_units ?? '--'}</p>
        </div>
      </div>

      {/* Urgent Batches Requiring Intervention */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden space-y-3 p-6">
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Batches Requiring Near-Term Intervention (&lt;14 Days Left)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Stratified batches recommended for expedited usage, scheduled elective surgeries, or cross-facility transfer.
          </p>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3">Facility</th>
                <th className="p-3">Blood Group</th>
                <th className="p-3">Component</th>
                <th className="p-3">Available Units</th>
                <th className="p-3">Expiry Date</th>
                <th className="p-3">Category</th>
                <th className="p-3">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expiryData?.urgent_batches?.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-6 text-center text-slate-400">
                    No urgent near-expiry batches detected. All active units possess healthy shelf life.
                  </td>
                </tr>
              ) : (
                expiryData?.urgent_batches?.map((b) => (
                  <tr key={b.inventory_id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3 font-medium text-slate-900">{b.facility_name}</td>
                    <td className="p-3 font-mono font-bold text-slate-900">{b.blood_group}</td>
                    <td className="p-3 text-slate-600 font-medium">{b.component}</td>
                    <td className="p-3 font-bold text-slate-900">{b.available_units} Units</td>
                    <td className="p-3 font-mono text-slate-700">
                      {formatShortDate(b.expiry_date)} ({b.days_until_expiry}d left)
                    </td>
                    <td className="p-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        b.category.includes('Expired')
                          ? 'bg-red-100 text-red-800'
                          : b.category.includes('Critical')
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {b.category}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600 text-[11px] font-medium">
                      {b.action_recommendation}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
