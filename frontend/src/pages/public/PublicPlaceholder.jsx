import React from 'react';
import { Search, Map, Calendar, Globe } from 'lucide-react';

export default function PublicPlaceholder() {
  return (
    <div className="max-w-xl mx-auto my-10 bg-white border border-slate-200 rounded-xl p-8 shadow-sm text-center space-y-4">
      <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
        <Globe className="w-6 h-6" />
      </div>
      <div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
          LIFE-LINK Unified Platform
        </span>
        <h1 className="text-xl font-bold text-slate-900 mt-2">
          Public Blood Search & Map Portal
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Reserved interface for citizen blood availability search, interactive geographic maps, and mobile donation camps.
        </p>
      </div>

      <div className="p-4 bg-slate-50 rounded-lg text-left text-xs text-slate-600 space-y-2 border border-slate-200">
        <p className="font-semibold text-slate-800">Integration Notes:</p>
        <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-500">
          <li>Target Directory: <code className="text-purple-700 font-mono">pages/public/</code></li>
          <li>Routes: <code className="font-mono">/find-blood</code>, <code className="font-mono">/blood-map</code>, <code className="font-mono">/camps</code></li>
          <li>API Endpoint: <code className="font-mono">GET /api/blood/search</code></li>
        </ul>
      </div>

      <div className="pt-2 text-xs text-slate-400">
        Status: Clean integration hook prepared.
      </div>
    </div>
  );
}
