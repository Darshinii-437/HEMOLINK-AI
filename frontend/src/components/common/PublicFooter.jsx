import React from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse, PhoneCall, ShieldAlert, HeartHandshake, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function PublicFooter() {
  const { t } = useApp();

  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-xs">
      {/* Top Banner with Emergency Contact Details */}
      <div className="bg-gradient-to-r from-red-950/80 via-slate-900 to-slate-950 border-b border-slate-800/80 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3 text-center md:text-left">
            <div className="w-10 h-10 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500 shrink-0">
              <PhoneCall className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">Emergency Medical & Blood Requisition Hotlines</p>
              <p className="text-slate-400 text-xs">
                Call <strong className="text-red-400 font-mono">104 / 108</strong> for Immediate Ambulance & Blood Dispatch | NOTTO Organ Registry: <strong className="text-emerald-400 font-mono">1800-11-4770</strong>
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3 shrink-0">
            <Link
              to="/emergency-request"
              className="bg-red-600 hover:bg-red-500 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
            >
              Submit Emergency Request
            </Link>
            <Link
              to="/organ/donate"
              className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all"
            >
              Pledge Organs Online
            </Link>
          </div>
        </div>
      </div>

      {/* Main Links & Information Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Brand Column */}
        <div className="space-y-3 md:col-span-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white">
              <HeartPulse className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-base text-white tracking-tight">
              HEMO<span className="text-red-500 ml-1">LINK</span>
            </span>
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            AI-powered emergency blood coordination and authorized organ transport platform. Designed to connect hospitals, blood centers, voluntary donors, and emergency transit teams.
          </p>
          <div className="pt-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 text-slate-300 border border-slate-800">
              HEMO LINK Unified Emergency Platform
            </span>
          </div>
        </div>

        {/* Public & Donor Portal */}
        <div className="space-y-2">
          <h4 className="text-white font-bold text-xs uppercase tracking-wider">Citizen & Donor Portal</h4>
          <ul className="space-y-1.5 text-xs text-slate-400">
            <li><Link to="/find-blood" className="hover:text-white transition-colors">Find Blood Availability</Link></li>
            <li><Link to="/blood-map" className="hover:text-white transition-colors">Blood Stock Map</Link></li>
            <li><Link to="/camps" className="hover:text-white transition-colors">Donation Camps & Drives</Link></li>
            <li><Link to="/awareness" className="hover:text-white transition-colors">Eligibility & Compatibility</Link></li>
            <li><Link to="/donor" className="hover:text-white transition-colors">Donor Dashboard</Link></li>
            <li><Link to="/donor/emergency-network" className="hover:text-white transition-colors">Volunteer Emergency Network</Link></li>
          </ul>
        </div>

        {/* Organ & Coordination */}
        <div className="space-y-2">
          <h4 className="text-white font-bold text-xs uppercase tracking-wider">Organ & Emergency Logistics</h4>
          <ul className="space-y-1.5 text-xs text-slate-400">
            <li><Link to="/organ/coordination" className="hover:text-white transition-colors font-medium text-emerald-400">Organ Coordination Hub (Merged)</Link></li>
            <li><Link to="/organ/coordination?tab=telemetry" className="hover:text-white transition-colors">Green Corridor Live Tracker</Link></li>
            <li><Link to="/organ/coordination?tab=pledge" className="hover:text-white transition-colors">Official Donor Pledge</Link></li>
            <li><Link to="/organ/coordination?tab=protocols" className="hover:text-white transition-colors">Organ Donation & Ischemia Protocols</Link></li>
            <li><Link to="/verification" className="hover:text-white transition-colors">Credential & License Verification</Link></li>
            <li><Link to="/compatibility" className="hover:text-white transition-colors">Compatibility Assist</Link></li>
          </ul>
        </div>

        {/* Clinical Core Workflows */}
        <div className="space-y-2">
          <h4 className="text-white font-bold text-xs uppercase tracking-wider">Hospital & Clinical Portals</h4>
          <ul className="space-y-1.5 text-xs text-slate-400">
            <li><Link to="/hospital" className="hover:text-white transition-colors">Hospital Command Center</Link></li>
            <li><Link to="/hospital/inventory" className="hover:text-white transition-colors">Hospital Inventory</Link></li>
            <li><Link to="/bloodbank" className="hover:text-white transition-colors">Blood Bank Stock Center</Link></li>
            <li><Link to="/ai" className="hover:text-white transition-colors">AI Demand & Shortage Prediction</Link></li>
            <li><Link to="/admin" className="hover:text-white transition-colors">Platform Governance Console</Link></li>
          </ul>
        </div>

      </div>

      {/* Statutory Clinical Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-900 text-[11px] text-slate-500 leading-relaxed">
        <div className="flex items-start space-x-2">
          <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p>
            <strong className="text-slate-400">CLINICAL & LEGAL SAFETY NOTICE:</strong> HEMO LINK provides real-time emergency blood & organ coordination and clinical decision-support tools. It does not replace formal laboratory crossmatching, pre-transfusion antibody screening, or physician-directed clinical transfusion orders. All organ donation pledges and coordination interfaces adhere strictly to the Transplantation of Human Organs Act (THOA) and National Organ & Tissue Transplant Organisation (NOTTO) ethical protocols. In medical emergencies, hospital staff must follow established statutory trauma care protocols.
          </p>
        </div>
        <div className="mt-3 flex flex-col sm:flex-row items-center justify-between text-slate-600 text-[10px]">
          <p>© 2026 HEMO LINK Emergency Blood & Organ Coordination Platform.</p>
          <p>24/7 Regional Blood Bank, Hospital & NOTTO Green Corridor Network.</p>
        </div>
      </div>
    </footer>
  );
}
