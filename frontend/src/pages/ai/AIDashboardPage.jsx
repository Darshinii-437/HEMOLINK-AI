import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  TrendingUp,
  AlertOctagon,
  Clock,
  Compass,
  ArrowRight,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Database,
  Zap
} from 'lucide-react';
import { api } from '../../services/api';
import EmergencySimulationModal from '../../components/emergency/EmergencySimulationModal';

export default function AIDashboardPage() {
  const [simModalOpen, setSimModalOpen] = useState(false);
  const [demandSummary, setDemandSummary] = useState(null);
  const [shortageSummary, setShortageSummary] = useState(null);
  const [expirySummary, setExpirySummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getDemandForecast({ horizon: 7, component: 'RBC' }),
      api.getShortageRisk({ horizon: 7, component: 'RBC' }),
      api.getExpiryAnalysis()
    ])
      .then(([demand, shortage, expiry]) => {
        setDemandSummary(demand);
        setShortageSummary(shortage);
        setExpirySummary(expiry);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-purple-600 font-semibold text-xs uppercase tracking-wider mb-1">
          <Cpu className="w-4 h-4" />
          <span>Predictive Intelligence Center</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          AI & Decision-Support Models
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Algorithmic demand forecasting, supply deficit risk scoring, and multi-factor source recommendations.
        </p>
      </div>

      {/* Autonomous Emergency Pipeline Simulation Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-slate-900 border border-purple-800/50 rounded-xl p-4 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-purple-900/40">
            <Zap className="w-5 h-5 text-amber-300 fill-current animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white flex items-center space-x-1.5">
              <span>Autonomous Decision Pipeline Simulation</span>
              <span className="text-[9px] bg-purple-800 text-purple-200 px-2 py-0.5 rounded-full font-mono uppercase">
                End-to-End
              </span>
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Simulate high-acuity trauma requisitions with automated ABO/Rh screening, Haversine matching, and cold-chain dispatch.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSimModalOpen(true)}
          className="inline-flex items-center space-x-1.5 bg-gradient-to-r from-purple-600 to-red-600 hover:from-purple-500 hover:to-red-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-md active:scale-95 shrink-0"
        >
          <Zap className="w-3.5 h-3.5 fill-current text-amber-300" />
          <span>Run Auto-Match Dispatch</span>
        </button>
      </div>

      {/* Clinical Decision-Support Governance Banner */}
      <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-5 shadow-xs space-y-2">
        <div className="flex items-start space-x-3">
          <Database className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
          <div className="text-xs text-purple-900 space-y-1">
            <p className="font-bold uppercase tracking-wider text-purple-950">
              Clinical Decision-Support Governance
            </p>
            <p className="leading-relaxed">
              Predictive models evaluate live facility inventory logs, expiry horizons, and historical regional consumption
              to provide operational prioritization indicators. Final transfusion and allocation decisions remain with authorized medical staff.
            </p>
          </div>
        </div>
      </div>

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* 1. Demand Prediction */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-indigo-300 transition-colors">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Active Baseline
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900">Demand Forecasting</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Projects hospital consumption by blood group and component over 7, 14, and 30-day horizons using
              rolling weighted averages and statistical variance bounds.
            </p>
            <div className="pt-2 text-xs text-slate-700 space-y-1">
              <p>Model: <strong className="font-mono text-slate-900">Weighted Rolling Baseline</strong></p>
              <p>7-Day Horizon Demand: <strong className="font-mono text-indigo-700">{demandSummary?.forecast_items?.reduce((a, b) => a + b.predicted_demand_units, 0) || '--'} Units</strong></p>
            </div>
          </div>

          <Link
            to="/ai/demand"
            className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
          >
            <span>Launch Demand Forecast</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 2. Shortage Risk Prediction */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-amber-300 transition-colors">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
                <AlertOctagon className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Risk Engine
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900">Shortage Deficit Risk</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Computes days-of-supply ratios comparing verified, non-expired inventory against projected burn rates to
              flag Critical and High stockout risks.
            </p>
            <div className="pt-2 text-xs text-slate-700 space-y-1">
              <p>Critical / High Alert Groups: <strong className="text-rose-600 font-bold">{(shortageSummary?.risk_summary?.Critical || 0) + (shortageSummary?.risk_summary?.High || 0)} Groups</strong></p>
              <p>Threshold Formula: <strong className="font-mono text-slate-900">&lt;2d: Critical, &lt;5d: High</strong></p>
            </div>
          </div>

          <Link
            to="/ai/shortage"
            className="w-full py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
          >
            <span>Evaluate Shortage Risk</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 3. Expiry Risk Monitor */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-rose-300 transition-colors">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                Deterministic
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900">Expiry Shelf-Life Analysis</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Deterministic First-Expired-First-Out (FEFO) audit. Surfaces urgent batches with fewer than 7 days of
              remaining stability for cross-facility redistribution.
            </p>
            <div className="pt-2 text-xs text-slate-700 space-y-1">
              <p>Near-Expiry Units (&lt;7d): <strong className="font-mono text-amber-700">{expirySummary?.near_expiry_units_7d || 0} Units</strong></p>
              <p>Total Batches Monitored: <strong className="font-mono text-slate-900">{expirySummary?.total_units_evaluated || 0} Units</strong></p>
            </div>
          </div>

          <Link
            to="/ai/expiry"
            className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
          >
            <span>Monitor Shelf Life</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 4. Potential Source Recommendation */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-teal-300 transition-colors">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-teal-50 text-teal-600 rounded-lg">
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                Multi-Factor Ranking
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900">Potential Source Recommendation</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Ranks regional facilities by matching ABO/Rh compatibility, non-expired unreserved stock, freshness
              buffer, and Haversine transit distance.
            </p>
            <div className="pt-2 text-xs text-slate-700 space-y-1">
              <p>Ranking Weights: <strong className="font-mono text-slate-900">ABO (30), Vol (25), Shelf (20), Dist (10)</strong></p>
              <p>Exclusion Policy: <strong className="text-slate-900">Strictly 0 Expired / 0 Unverified</strong></p>
            </div>
          </div>

          <Link
            to="/ai/source-recommendation"
            className="w-full py-2 bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
          >
            <span>Launch Source Matcher</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>

      <EmergencySimulationModal
        isOpen={simModalOpen}
        onClose={() => setSimModalOpen(false)}
      />
    </div>
  );
}
