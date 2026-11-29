import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AlertOctagon, ShieldAlert, AlertTriangle, RefreshCw, Layers, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';

const HORIZONS = [7, 14, 30];

export default function ShortagePredictionPage() {
  const { activeFacilityId } = useOutletContext();
  const [horizon, setHorizon] = useState(7);
  const [component, setComponent] = useState('RBC');
  const [shortageData, setShortageData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getShortageRisk({
        horizon,
        component,
        facility_id: activeFacilityId || undefined
      });
      setShortageData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [horizon, component, activeFacilityId]);

  const getRiskBadge = (level) => {
    switch (level) {
      case 'Critical':
        return 'bg-red-100 text-red-800 border-red-300 font-bold animate-pulse';
      case 'High':
        return 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
      case 'Moderate':
        return 'bg-amber-100 text-amber-800 border-amber-300 font-semibold';
      case 'Low':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-medium';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <AlertOctagon className="w-4 h-4" />
            <span>Supply Deficit Assessment</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Shortage Risk Prediction Model
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Algorithmic comparison of verified eligible stock against projected burn rates to avert trauma stockouts.
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-500' : ''}`} />
        </button>
      </div>

      {/* Horizon Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center space-x-3">
          <span className="font-semibold text-slate-700">Evaluation Window:</span>
          <div className="flex space-x-1.5">
            {HORIZONS.map((h) => (
              <button
                key={h}
                onClick={() => setHorizon(h)}
                className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                  horizon === h
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {h} Days
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <span className="font-semibold text-slate-700">Component:</span>
          <select
            value={component}
            onChange={(e) => setComponent(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-800 text-xs focus:outline-none"
          >
            <option value="RBC">RBC</option>
            <option value="Platelets">Platelets</option>
            <option value="Plasma">Plasma</option>
            <option value="Whole Blood">Whole Blood</option>
          </select>
        </div>
      </div>

      {/* Risk Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-center">
          <p className="text-[10px] uppercase font-bold text-red-600 tracking-wider">Critical Risk (&lt;2d)</p>
          <p className="text-2xl font-bold text-red-900 mt-1">{shortageData?.risk_summary?.Critical ?? 0}</p>
        </div>
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-center">
          <p className="text-[10px] uppercase font-bold text-rose-600 tracking-wider">High Risk (&lt;5d)</p>
          <p className="text-2xl font-bold text-rose-900 mt-1">{shortageData?.risk_summary?.High ?? 0}</p>
        </div>
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center">
          <p className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">Moderate Buffer (&lt;10d)</p>
          <p className="text-2xl font-bold text-amber-900 mt-1">{shortageData?.risk_summary?.Moderate ?? 0}</p>
        </div>
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
          <p className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">Low Risk (≥10d)</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1">{shortageData?.risk_summary?.Low ?? 0}</p>
        </div>
      </div>

      {/* Shortage Risk Assessment Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Shortage Risk by Blood Group ({horizon}-Day Window)
          </h2>
          <span className="text-[11px] text-slate-500 font-mono">
            Evaluated against non-expired, unreserved inventory
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Blood Group</th>
                <th className="p-3.5">Eligible Stock</th>
                <th className="p-3.5">Projected Demand</th>
                <th className="p-3.5">Net Balance</th>
                <th className="p-3.5">Days of Supply</th>
                <th className="p-3.5">Risk Score</th>
                <th className="p-3.5">Risk Level</th>
                <th className="p-3.5">Contributing Drivers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shortageData?.items?.map((item) => (
                <tr key={item.blood_group} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <span className="font-mono font-bold text-sm text-slate-900 px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                      {item.blood_group}
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-slate-800">{item.eligible_available_units} Units</td>
                  <td className="p-3.5 font-mono text-slate-600">{item.predicted_demand_units} Units</td>
                  <td className="p-3.5">
                    <span className={`font-mono font-bold ${
                      item.projected_net_balance < 0 ? 'text-red-600' : 'text-emerald-600'
                    }`}>
                      {item.projected_net_balance > 0 ? `+${item.projected_net_balance}` : item.projected_net_balance} Units
                    </span>
                  </td>
                  <td className="p-3.5 font-mono font-semibold text-slate-900">
                    {item.days_of_supply} Days
                  </td>
                  <td className="p-3.5 font-mono text-slate-700">
                    {item.risk_score} / 100
                  </td>
                  <td className="p-3.5">
                    <span className={`inline-block px-2.5 py-1 rounded text-[10px] uppercase border ${getRiskBadge(item.risk_level)}`}>
                      {item.risk_level}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-600">
                    <div className="space-y-0.5">
                      {item.contributing_factors.map((f, i) => (
                        <p key={i} className="text-[11px] flex items-center space-x-1">
                          <span className="w-1 h-1 bg-slate-400 rounded-full inline-block"></span>
                          <span>{f}</span>
                        </p>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
