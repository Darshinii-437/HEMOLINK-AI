import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Search,
  CheckCircle2,
  Building2,
  Layers,
  FileText,
  Network,
  Droplet,
  Boxes,
  Cpu,
  TrendingUp,
  AlertOctagon,
  Clock,
  Compass,
  HeartHandshake,
  UserCheck,
  Radio,
  ShieldCheck,
  Heart,
  Calendar,
  Lock,
  Sparkles,
  Home,
  User,
  Award
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Sidebar() {
  const { user } = useApp();
  const role = user?.role || 'donor';
  const isStaff = ['hospital', 'blood_bank', 'admin'].includes(role);
  const isHospitalOrAdmin = ['hospital', 'admin'].includes(role);
  const isDonorOrAdmin = ['donor', 'admin'].includes(role);
  const isAdmin = role === 'admin';
  const location = useLocation();
  const currentTab = new URLSearchParams(location.search).get('tab') || 'all';

  const navLinkClass = ({ isActive }) =>
    `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
      isActive
        ? 'bg-red-50 text-red-700 font-semibold shadow-xs'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  const organNavLinkClass = (tabKey) => {
    const isOrganActive = location.pathname === '/hospital/organ' && currentTab === tabKey;
    return `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
      isOrganActive
        ? 'bg-emerald-50 text-emerald-800 font-semibold shadow-xs'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-6 flex-1 overflow-y-auto">

        {/* Quick Back to Public Portal */}
        <NavLink
          to="/"
          className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition-colors"
        >
          <span className="flex items-center space-x-2">
            <Home className="w-3.5 h-3.5 text-slate-600" />
            <span>← Back to Public Portal</span>
          </span>
        </NavLink>

        {/* 1. Blood Emergency Operations */}
        {isStaff && (
        <div>
          <p className="text-[11px] font-bold text-red-600 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Blood Emergency Operations</span>
          </p>
          <div className="space-y-1">
            <NavLink to="/emergency/request" className={navLinkClass}>
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span>Submit Blood Request</span>
            </NavLink>
            <NavLink
              to="/emergency/track/LL-1001"
              className={() =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  location.pathname.startsWith('/emergency/track')
                    ? 'bg-red-50 text-red-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              <Search className="w-4 h-4 text-blue-500" />
              <span>Track Emergency Request</span>
            </NavLink>
            <NavLink to="/emergency/compatibility" className={navLinkClass}>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Compatibility Assist</span>
            </NavLink>
          </div>
        </div>
        )}

        {/* 2. Organ Coordination & Green Corridor (All-in-One Hub) */}
        {isHospitalOrAdmin && (
        <div>
          <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Organ Coordination (Merged Hub)</span>
          </p>
          <div className="space-y-1">
            <NavLink to="/hospital/organ" className={() => organNavLinkClass('all')}>
              <HeartHandshake className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-800">Organ Coordination Hub</span>
            </NavLink>
            <NavLink to="/hospital/organ?tab=cases" className={() => organNavLinkClass('cases')}>
              <Layers className="w-4 h-4 text-teal-600" />
              <span>Active Allocation Cases</span>
            </NavLink>
            <NavLink to="/hospital/organ?tab=telemetry" className={() => organNavLinkClass('telemetry')}>
              <Compass className="w-4 h-4 text-teal-600" />
              <span>Green Corridor Telemetry</span>
            </NavLink>
            <NavLink to="/hospital/organ?tab=pledge" className={() => organNavLinkClass('pledge')}>
              <Heart className="w-4 h-4 text-rose-600" />
              <span>Donor Pledge Registry</span>
            </NavLink>
            <NavLink to="/hospital/organ?tab=protocols" className={() => organNavLinkClass('protocols')}>
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Clinical Ischemia Protocols</span>
            </NavLink>
          </div>
        </div>
        )}

        {/* 3. Hospital & Blood Bank Network */}
        {isStaff && (
        <div>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>Hospital & Bank Operations</span>
          </p>
          <div className="space-y-1">
            {isHospitalOrAdmin && (
              <>
                <NavLink to="/hospital" end className={navLinkClass}>
                  <Building2 className="w-4 h-4 text-slate-500" />
                  <span>Hospital Dashboard</span>
                </NavLink>
                <NavLink to="/hospital/inventory" className={navLinkClass}>
                  <Layers className="w-4 h-4 text-slate-500" />
                  <span>Hospital Inventory</span>
                </NavLink>
                <NavLink to="/hospital/requests" className={navLinkClass}>
                  <FileText className="w-4 h-4 text-slate-500" />
                  <span>Emergency Requests</span>
                </NavLink>
              </>
            )}
            <NavLink to="/bloodbank" end className={navLinkClass}>
              <Droplet className="w-4 h-4 text-red-500" />
              <span>Blood Bank Center</span>
            </NavLink>
            <NavLink to="/bloodbank/inventory" className={navLinkClass}>
              <Boxes className="w-4 h-4 text-slate-500" />
              <span>Stock Management</span>
            </NavLink>
            <NavLink to="/bloodbank/requests" className={navLinkClass}>
              <FileText className="w-4 h-4 text-rose-500" />
              <span>Fulfillment Queue</span>
            </NavLink>
            <NavLink to="/hospital/network" className={navLinkClass}>
              <Network className="w-4 h-4 text-slate-500" />
              <span>Facility Network</span>
            </NavLink>
          </div>
        </div>
        )}

        {/* 4. AI Predictive Intelligence */}
        {isStaff && (
        <div>
          <p className="text-[11px] font-bold text-purple-600 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
            <Cpu className="w-3.5 h-3.5" />
            <span>AI & Predictive Intelligence</span>
          </p>
          <div className="space-y-1">
            <NavLink to="/ai" end className={navLinkClass}>
              <Sparkles className="w-4 h-4 text-purple-500" />
              <span>AI Overview & Health</span>
            </NavLink>
            <NavLink to="/ai/demand" className={navLinkClass}>
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              <span>Demand Prediction</span>
            </NavLink>
            <NavLink to="/ai/shortage" className={navLinkClass}>
              <AlertOctagon className="w-4 h-4 text-amber-500" />
              <span>Shortage Risk Alert</span>
            </NavLink>
            <NavLink to="/ai/expiry" className={navLinkClass}>
              <Clock className="w-4 h-4 text-rose-500" />
              <span>Expiry Risk Monitor</span>
            </NavLink>
            <NavLink to="/ai/source-recommendation" className={navLinkClass}>
              <Compass className="w-4 h-4 text-teal-500" />
              <span>Source Recommendation</span>
            </NavLink>
          </div>
        </div>
        )}

        {/* 5. Citizen & Voluntary Donor Network */}
        <div>
          <p className="text-[11px] font-bold text-rose-600 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
            <UserCheck className="w-3.5 h-3.5" />
            <span>{isDonorOrAdmin ? 'Donor & Verification Portal' : 'Verification & Governance'}</span>
          </p>
          <div className="space-y-1">
            {isDonorOrAdmin && (
              <>
                <NavLink to="/donor" end className={navLinkClass}>
                  <UserCheck className="w-4 h-4 text-rose-500" />
                  <span>Donor Portal Dashboard</span>
                </NavLink>
                <NavLink to="/donor/profile" className={navLinkClass}>
                  <User className="w-4 h-4 text-slate-500" />
                  <span>Profile & Preferences</span>
                </NavLink>
                <NavLink to="/donor/history" className={navLinkClass}>
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Donation History</span>
                </NavLink>
                <NavLink to="/donor/appointments" className={navLinkClass}>
                  <Calendar className="w-4 h-4 text-blue-500" />
                  <span>Donation Appointments</span>
                </NavLink>
                <NavLink to="/donor/emergency-alerts" className={navLinkClass}>
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  <span>Donor SOS Broadcasts</span>
                </NavLink>
                <NavLink to="/donor/emergency-network" className={navLinkClass}>
                  <Radio className="w-4 h-4 text-purple-500" />
                  <span>Volunteer Responder Map</span>
                </NavLink>
              </>
            )}
            <NavLink to="/verification/status" className={navLinkClass}>
              <ShieldCheck className="w-4 h-4 text-blue-500" />
              <span>Universal Verification</span>
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <Lock className="w-4 h-4 text-indigo-500" />
                <span>Admin Management</span>
              </NavLink>
            )}
            <NavLink to="/" className={navLinkClass}>
              <Home className="w-4 h-4 text-slate-500" />
              <span>Public Portal Home</span>
            </NavLink>
          </div>
        </div>

      </div>

      {/* Footer System Info */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-500">
        <p className="font-semibold text-slate-700">HEMO LINK Platform v1.0</p>
        <p className="mt-0.5 text-slate-400">Unified Emergency Blood & Organ Network</p>
      </div>
    </aside>
  );
}
