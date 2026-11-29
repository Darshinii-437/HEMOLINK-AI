import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toast } = useApp();

  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full animate-bounce-once">
      <div
        className={`flex items-start space-x-3 p-4 rounded-xl shadow-xl border backdrop-blur-md ${
          isSuccess
            ? 'bg-emerald-900/90 border-emerald-700 text-emerald-100 shadow-emerald-950/40'
            : isError
            ? 'bg-rose-900/90 border-rose-700 text-rose-100 shadow-rose-950/40'
            : 'bg-slate-900/95 border-slate-700 text-slate-100 shadow-slate-950/50'
        }`}
      >
        <div className="shrink-0 mt-0.5">
          {isSuccess && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          {isError && <AlertCircle className="w-5 h-5 text-rose-400" />}
          {!isSuccess && !isError && <Info className="w-5 h-5 text-blue-400" />}
        </div>
        <div className="flex-1 text-xs font-medium leading-relaxed">
          {toast.message}
        </div>
      </div>
    </div>
  );
}
