import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, HeartPulse, Hospital, Zap, Home, LogOut, User } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import EmergencySimulationModal from '../emergency/EmergencySimulationModal';
import LanguageSelector from './LanguageSelector';

export default function Navbar({ activeFacilityId, onFacilityChange, facilities }) {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const [serverStatus, setServerStatus] = useState('checking');
  const [simModalOpen, setSimModalOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  useEffect(() => {
    api.getHealth()
      .then(() => setServerStatus('connected'))
      .catch(() => setServerStatus('offline'));
  }, []);

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
      <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        
        {/* Brand */}
        <div className="flex items-center space-x-2.5 shrink-0">
          <Link to="/hospital" className="flex items-center space-x-2 group">
            <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-md shadow-red-900/40 group-hover:bg-red-500 transition-colors">
              <HeartPulse className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white flex items-center">
                HEMO<span className="text-red-500 ml-1">LINK</span>
              </span>
              <span className="block text-[9px] text-slate-400 uppercase tracking-widest -mt-1 font-semibold">
                Blood & Organ Coordination
              </span>
            </div>
          </Link>

          {/* Unified Platform Badge */}
          <span className="hidden 2xl:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 shadow-xs whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-1.5" />
            Unified Network
          </span>
        </div>

        {/* Center / Role Scoping Selector */}
        <div className="hidden lg:flex items-center space-x-2 min-w-0">
          <label className="text-xs text-slate-400 flex items-center space-x-1 shrink-0">
            <Hospital className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden 2xl:inline">Active Facility:</span>
          </label>
          <select
            value={activeFacilityId || ''}
            onChange={(e) => onFacilityChange(e.target.value ? Number(e.target.value) : null)}
            className="bg-slate-800 border border-slate-700 text-xs text-white rounded-md px-2 py-1.5 max-w-[190px] truncate focus:outline-none focus:ring-1 focus:ring-red-500"
          >
            <option value="">All Facilities (System Overview)</option>
            {facilities?.map((f) => (
              <option key={f.id} value={f.id}>
                {f.facility_type === 'blood_bank' ? '🩸 ' : '🏥 '}
                {f.name}
              </option>
            ))}
          </select>
        </div>

        {/* Right side items */}
        <div className="flex items-center space-x-2 shrink-0">
          {/* Server status pill */}
          <div
            className="hidden sm:flex items-center space-x-1.5 text-xs px-2 py-1 rounded-full bg-slate-800/80 border border-slate-700 whitespace-nowrap"
            title={serverStatus === 'connected' ? 'API Online' : serverStatus}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                serverStatus === 'connected'
                  ? 'bg-emerald-400 ring-2 ring-emerald-500/20'
                  : serverStatus === 'checking'
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-red-400'
              }`}
            />
            <span className="hidden 2xl:inline text-slate-300 text-[11px] capitalize">
              {serverStatus === 'connected' ? 'API Online' : serverStatus}
            </span>
          </div>

          {/* Public Portal Switch */}
          <Link
            to="/"
            className="flex items-center space-x-1.5 text-xs text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors whitespace-nowrap"
            title="Switch to Public Portal"
          >
            <Home className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Public Portal</span>
          </Link>

          <LanguageSelector />

          {/* Quick Auto-Match Dispatch Trigger Button */}
          <button
            type="button"
            onClick={() => setSimModalOpen(true)}
            className="flex items-center space-x-1.5 bg-gradient-to-r from-amber-600 to-red-600 hover:from-amber-500 hover:to-red-500 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg shadow-sm transition-all shadow-amber-900/20 active:scale-95 whitespace-nowrap"
            title="Execute automated emergency source matching & dispatch"
          >
            <Zap className="w-3.5 h-3.5 fill-current text-amber-200" />
            <span className="hidden sm:inline">Rapid Dispatch</span>
            <span className="sm:hidden">Dispatch</span>
          </button>

          {/* Quick Emergency Request Button */}
          <Link
            to="/emergency/request"
            className="flex items-center space-x-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition-all shadow-red-900/30 whitespace-nowrap"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Emergency Request</span>
            <span className="hidden sm:inline xl:hidden">Request</span>
          </Link>

          {/* Authenticated User & Sign Out */}
          {user && (
            <div className="flex items-center space-x-1.5 pl-2 border-l border-slate-800">
              <div className="hidden md:flex items-center space-x-1.5 text-xs bg-slate-800 px-2 py-1.5 rounded-lg border border-slate-700">
                <User className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span className="font-semibold text-slate-200 max-w-[85px] truncate">{user.full_name}</span>
                <span className="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-slate-900 text-slate-400">
                  {user.role.replace('_', ' ')}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

      </div>

      <EmergencySimulationModal
        isOpen={simModalOpen}
        onClose={() => setSimModalOpen(false)}
      />
    </header>
  );
}
