import React from 'react';
import { Lock, UserCheck, KeyRound, Shield } from 'lucide-react';

export default function AuthPlaceholder() {
  return (
    <div className="max-w-md mx-auto my-12 bg-white border border-slate-200 rounded-xl p-8 shadow-sm text-center space-y-4">
      <div className="w-12 h-12 bg-slate-100 text-slate-700 rounded-full flex items-center justify-center mx-auto">
        <Lock className="w-6 h-6" />
      </div>
      <div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
          LIFE-LINK Unified Platform
        </span>
        <h1 className="text-xl font-bold text-slate-900 mt-2">
          Authentication & OTP Interface
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Reserved integration location for Login, Registration, Password Recovery, and Multi-Factor OTP.
        </p>
      </div>

      <div className="p-4 bg-slate-50 rounded-lg text-left text-xs text-slate-600 space-y-2 border border-slate-200">
        <p className="font-semibold text-slate-800">Integration Notes:</p>
        <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-500">
          <li>Target File: <code className="text-indigo-700 font-mono">pages/auth/LoginPage.jsx</code></li>
          <li>Routes: <code className="font-mono">/login</code>, <code className="font-mono">/register</code></li>
          <li>All shared layouts and secure backend APIs remain fully intact.</li>
        </ul>
      </div>

      <div className="pt-2 text-xs text-slate-400">
        Demo Mode: Backend currently operates in open development/college demo mode.
      </div>
    </div>
  );
}
