import React from 'react';
import { ShieldCheck, Users, Settings } from 'lucide-react';

export default function AdminPlaceholder() {
  return (
    <div className="max-w-xl mx-auto my-10 bg-white border border-slate-200 rounded-xl p-8 shadow-sm text-center space-y-4">
      <div className="w-12 h-12 bg-slate-100 text-slate-800 rounded-full flex items-center justify-center mx-auto">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
          Reserved Module
        </span>
        <h1 className="text-xl font-bold text-slate-900 mt-2">
          Platform Administration & Governance
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Reserved interface for facility credential verification, user permission roles, and audit compliance logs.
        </p>
      </div>

      <div className="p-4 bg-slate-50 rounded-lg text-left text-xs text-slate-600 space-y-2 border border-slate-200">
        <p className="font-semibold text-slate-800">Integration Notes:</p>
        <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-500">
          <li>Target Directory: <code className="text-purple-700 font-mono">pages/admin/</code></li>
          <li>Routes: <code className="font-mono">/admin</code>, <code className="font-mono">/admin/facilities</code></li>
        </ul>
      </div>
    </div>
  );
}
