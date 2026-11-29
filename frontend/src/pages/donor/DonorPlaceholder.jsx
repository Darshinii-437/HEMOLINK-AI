import React from 'react';
import { UserCheck, Heart, History, Bell } from 'lucide-react';

export default function DonorPlaceholder() {
  return (
    <div className="max-w-xl mx-auto my-10 bg-white border border-slate-200 rounded-xl p-8 shadow-sm text-center space-y-4">
      <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
        <Heart className="w-6 h-6" />
      </div>
      <div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
          LIFE-LINK Unified Platform
        </span>
        <h1 className="text-xl font-bold text-slate-900 mt-2">
          Donor Portal & Donation History
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Reserved interface for voluntary donor registration, eligibility screening, donation appointments, and community emergency alerts.
        </p>
      </div>

      <div className="p-4 bg-slate-50 rounded-lg text-left text-xs text-slate-600 space-y-2 border border-slate-200">
        <p className="font-semibold text-slate-800">Integration Notes:</p>
        <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-500">
          <li>Target Directory: <code className="text-purple-700 font-mono">pages/donor/</code></li>
          <li>Routes: <code className="font-mono">/donor</code>, <code className="font-mono">/donor/profile</code>, <code className="font-mono">/donor/history</code></li>
          <li>Compatible with existing Vite build and Tailwind theme.</li>
        </ul>
      </div>

      <div className="pt-2 text-xs text-slate-400">
        Status: Production Ready.
      </div>
    </div>
  );
}
