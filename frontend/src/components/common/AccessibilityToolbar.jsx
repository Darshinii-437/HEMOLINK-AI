import React from 'react';
import { Eye, Type, Volume2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function AccessibilityToolbar() {
  const { highContrast, toggleContrast, fontSize, cycleFontSize, t, showToast } = useApp();

  const handleSpeakNotice = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const text = `${t('brand_name')}. ${t('hero_title_1')} ${t('hero_desc')}`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
      showToast('Screen reader announcement started.', 'info');
    } else {
      showToast('Speech synthesis not supported in this browser.', 'error');
    }
  };

  return (
    <div className="flex items-center space-x-1.5 bg-slate-800/90 border border-slate-700 rounded-lg p-1 text-xs">
      {/* High Contrast Toggle */}
      <button
        type="button"
        onClick={toggleContrast}
        className={`flex items-center space-x-1 px-2 py-1 rounded transition-all ${
          highContrast
            ? 'bg-amber-400 text-slate-950 font-bold'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }`}
        title={t('a11y_high_contrast')}
      >
        <Eye className="w-3.5 h-3.5" />
        <span className="hidden sm:inline text-[11px]">
          {highContrast ? 'High Contrast' : 'Contrast'}
        </span>
      </button>

      {/* Font Size Toggle */}
      <button
        type="button"
        onClick={cycleFontSize}
        className="flex items-center space-x-1 px-2 py-1 rounded text-slate-300 hover:text-white hover:bg-slate-700/60 transition-all"
        title="Cycle Text Scaling: Normal -> Large -> XL"
      >
        <Type className="w-3.5 h-3.5" />
        <span className="font-mono text-[11px] font-bold">
          {fontSize === 'normal' ? 'A' : fontSize === 'large' ? 'A+' : 'A++'}
        </span>
      </button>

      {/* Text to Speech Helper */}
      <button
        type="button"
        onClick={handleSpeakNotice}
        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700/60 transition-all"
        title="Read platform overview aloud"
      >
        <Volume2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
