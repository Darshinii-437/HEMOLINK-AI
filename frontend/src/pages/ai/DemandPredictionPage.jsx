import React, { useState, useEffect } from 'react';
import { TrendingUp, RefreshCw, Layers, Calendar, Info } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { api } from '../../services/api';

const HORIZONS = [7, 14, 30];
const COMPONENTS = ['RBC', 'Whole Blood', 'Platelets', 'Plasma', 'Cryoprecipitate'];

export default function DemandPredictionPage() {
  const [horizon, setHorizon] = useState(7);
  const [component, setComponent] = useState('RBC');
  const [predictionData, setPredictionData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getDemandForecast({ horizon, component });
      setPredictionData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [horizon, component]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <TrendingUp className="w-4 h-4" />
            <span>Demand Intelligence</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Blood Demand Prediction Model
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistical forecasting across ABO/Rh blood groups for proactive hospital inventory planning.
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-500' : ''}`} />
        </button>
      </div>

      {/* Control Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span className="font-semibold text-slate-700">Forecast Horizon:</span>
          </div>
          <div className="flex space-x-1.5">
            {HORIZONS.map((h) => (
              <button
                key={h}
                onClick={() => setHorizon(h)}
                className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                  horizon === h
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {h} Days
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <span className="font-semibold text-slate-700">Component Fraction:</span>
          <select
            value={component}
            onChange={(e) => setComponent(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-800 text-xs focus:outline-none"
          >
            {COMPONENTS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Recharts Daily Projection Graph */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Projected Daily Demand Curve ({horizon} Days)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Projected consumption units for {component}</p>
          </div>
          <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded">
            Model: {predictionData?.baseline_model}
          </span>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={predictionData?.daily_trend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line type="monotone" dataKey="O+" stroke="#dc2626" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="O-" stroke="#7c3aed" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="A+" stroke="#0284c7" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="B+" stroke="#10b981" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="total" stroke="#0f172a" strokeWidth={2.5} strokeDasharray="5 5" name="Total Daily Demand" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Forecast Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            ABO/Rh Demand Forecast & Confidence Margins
          </h2>
          <span className="text-xs text-slate-500">Benchmark: {predictionData?.data_source}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Blood Group</th>
                <th className="p-3.5">Component</th>
                <th className="p-3.5">Weekly Average</th>
                <th className="p-3.5">Predicted Demand ({horizon}d)</th>
                <th className="p-3.5">Confidence Interval (±15%)</th>
                <th className="p-3.5">Trend Vector</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {predictionData?.forecast_items?.map((item) => (
                <tr key={item.blood_group} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <span className="font-mono font-bold text-sm text-slate-900 px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                      {item.blood_group}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-600 font-medium">{item.component}</td>
                  <td className="p-3.5 font-mono text-slate-700">{item.historical_weekly_avg} Units/wk</td>
                  <td className="p-3.5 font-mono font-bold text-indigo-700 text-sm">
                    {item.predicted_demand_units} Units
                  </td>
                  <td className="p-3.5 font-mono text-slate-500">
                    [{item.confidence_interval.lower} - {item.confidence_interval.upper} Units]
                  </td>
                  <td className="p-3.5">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.trend_direction === 'increasing'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {item.trend_direction}
                    </span>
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
