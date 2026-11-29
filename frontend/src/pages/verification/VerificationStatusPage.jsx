import React, { useState } from 'react';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  Building2,
  User,
  Heart,
  Clock,
  AlertCircle,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { verificationService } from '../../services/verificationService';
import { useApp } from '../../context/AppContext';

export default function VerificationStatusPage() {
  const { showToast } = useApp();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [searched, setSearched] = useState(false);

  const runVerification = async (val) => {
    const trimmed = val.trim();
    if (!trimmed) return;

    setLoading(true);
    setSearched(true);
    try {
      const res = await verificationService.checkStatus(trimmed);
      setResult(res);
      if (res.entity_type !== 'Unknown' && res.is_verified) {
        showToast('Valid verified credential found in state registry!', 'success');
      } else if (res.entity_type !== 'Unknown') {
        showToast(`${res.entity_type} located (${res.status}).`, 'info');
      } else {
        showToast('No match found in current verification database.', 'info');
      }
    } catch (err) {
      showToast(err.message || 'Verification check failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    await runVerification(query);
  };

  const handleQuickSearch = (val) => {
    setQuery(val);
    runVerification(val);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div className="flex items-center space-x-2 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-1">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Statutory Credential Authentication</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold">
          Universal Verification Portal
        </h1>
        <p className="text-slate-300 text-sm mt-1 max-w-xl">
          Search and verify authenticated medical facilities, registered blood donors, and NOTTO organ donation pledges.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <form onSubmit={handleSearch} className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Enter Facility License, Donor Phone/Email, or Pledge ID
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Metro General Hospital, +91-98401-23456, or NOTTO-PLG-49102"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 shrink-0"
            >
              {loading ? (
                <span>Checking Registry...</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify Authenticity</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Quick Search Examples */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-400 text-[11px] font-semibold">Quick verification examples:</span>
          <button
            type="button"
            onClick={() => handleQuickSearch('Metro General Hospital')}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-mono transition-colors"
          >
            Metro General Hospital
          </button>
          <button
            type="button"
            onClick={() => handleQuickSearch('+91-98401-23456')}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-mono transition-colors"
          >
            +91-98401-23456 (Donor)
          </button>
          <button
            type="button"
            onClick={() => handleQuickSearch('NOTTO-PLG-49102')}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-mono transition-colors"
          >
            NOTTO-PLG-49102
          </button>
        </div>
      </div>

      {/* Verification Result Display */}
      {searched && result && (
        <div className="space-y-4">
          {result.entity_type !== 'Unknown' ? (
            <div className={`bg-white rounded-2xl border-2 ${result.is_verified ? 'border-emerald-500' : 'border-amber-400'} p-6 shadow-md space-y-4`}>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center space-x-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${result.is_verified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {result.is_verified ? <CheckCircle2 className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 text-[10px] font-black uppercase rounded ${result.is_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {result.status}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {result.entity_type}
                      </span>
                    </div>
                    <h2 className="text-xl font-black text-slate-800 mt-0.5">
                      {result.name}
                    </h2>
                  </div>
                </div>

                <div className="hidden sm:flex flex-col items-end text-right">
                  <span className="text-[10px] font-mono text-slate-400">Registry Identifier</span>
                  <span className={`text-xs font-mono font-bold ${result.is_verified ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {result.identifier || 'REG-VERIFIED'}
                  </span>
                </div>
              </div>

              {/* Entity Specific Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Category</span>
                  <p className="font-bold text-slate-800 mt-0.5">{result.category}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Location</span>
                  <p className="font-bold text-slate-800 mt-0.5">{result.city}{result.state ? `, ${result.state}` : ''}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Issuing / Compliance Authority</span>
                  <p className="font-bold text-slate-800 mt-0.5">{result.compliance_authority}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                <span>{result.message}</span>
                <span className={`font-bold ${result.is_verified ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {result.is_verified ? 'Validation Status: VERIFIED' : 'Validation Status: PENDING'}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
              <XCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">
                No Record Found in Active Registry
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No verified medical facility, registered donor, or organ pledge matches the query <strong className="font-mono text-slate-800">"{query}"</strong>. Check the spelling or contact hospital administration for certification inquiries.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
