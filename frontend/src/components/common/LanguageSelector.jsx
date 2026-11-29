import React from 'react';
import { Globe } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function LanguageSelector({ compact = false }) {
  const { language, setLanguage, t } = useApp();

  return (
    <div className="flex items-center space-x-1 bg-slate-800/90 border border-slate-700 rounded-lg p-1 text-xs">
      <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2 py-1 rounded font-medium transition-all ${
          language === 'en'
            ? 'bg-red-600 text-white shadow-xs font-bold'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }`}
        title="Switch to English"
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ta')}
        className={`px-2 py-1 rounded font-medium transition-all ${
          language === 'ta'
            ? 'bg-red-600 text-white shadow-xs font-bold'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }`}
        title="தமிழுக்கு மாறுக"
      >
        தமிழ்
      </button>
    </div>
  );
}
