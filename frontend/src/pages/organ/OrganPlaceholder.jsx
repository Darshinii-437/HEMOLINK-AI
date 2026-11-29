import React from 'react';
import { HeartHandshake, Truck, ShieldAlert } from 'lucide-react';

export default function OrganPlaceholder() {
  return (
    <div className="max-w-xl mx-auto my-10 bg-white border border-slate-200 rounded-xl p-8 shadow-sm text-center space-y-4">
      <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
        <HeartHandshake className="w-6 h-6" />
      </div>
      <div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
          LIFE-LINK Unified Platform
        </span>
        <h1 className="text-xl font-bold text-slate-900 mt-2">
          Organ Donation & Transport Coordination
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Reserved interface for organ donation pledge registration, tissue matching information, and green-corridor transport coordination.
        </p>
      </div>

      <div className="p-4 bg-slate-50 rounded-lg text-left text-xs text-slate-600 space-y-2 border border-slate-200">
        <p className="font-semibold text-slate-800">Integration Notes:</p>
        <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-500">
          <li>Target Directory: <code className="text-purple-700 font-mono">pages/organ/</code></li>
          <li>Routes: <code className="font-mono">/organ</code>, <code className="font-mono">/organ/transport</code></li>
          <li>Disclaimer: Must include explicit notification that official allocation complies with national transplant registry laws.</li>
        </ul>
      </div>

      <div className="pt-2 text-xs text-slate-400">
        Status: Clean integration hook prepared.
      </div>
    </div>
  );
}
