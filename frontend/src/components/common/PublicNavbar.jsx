import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Search,
  MapPin,
  Calendar,
  BookOpen,
  HeartHandshake,
  AlertTriangle,
  User,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Hospital
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import LanguageSelector from './LanguageSelector';
import AccessibilityToolbar from './AccessibilityToolbar';

export default function PublicNavbar() {
  const { t, user, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }) =>
    `px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
      isActive
        ? 'bg-red-600/20 text-red-400 border border-red-500/30'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `flex items-center space-x-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
      isActive
        ? 'bg-red-600 text-white font-bold'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 shadow-md">
      {/* Top Accessibility & Emergency Hotline Strip */}
      <div className="bg-slate-950/80 border-b border-slate-800/80 text-[11px] text-slate-400 px-4 py-1.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="flex items-center space-x-1 text-red-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block mr-1"></span>
              24/7 National Emergency Hotline: <span className="underline ml-1">104 / 108</span>
            </span>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:inline text-slate-400">
              NOTTO Organ Donation Toll-Free: 1800-11-4770
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <AccessibilityToolbar />
            <LanguageSelector />
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        
        {/* Brand */}
        <Link to="/" className="flex items-center space-x-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-700 to-rose-500 flex items-center justify-center text-white shadow-md shadow-red-900/40 group-hover:scale-105 transition-transform">
            <HeartPulse className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="font-extrabold text-lg tracking-tight text-white flex items-center">
              HEMO<span className="text-red-500 ml-1">LINK</span>
            </span>
            <span className="block text-[9px] text-slate-400 uppercase tracking-widest -mt-1 font-semibold">
              Emergency Coordination
            </span>
          </div>
        </Link>

        {/* Desktop Primary Navigation Links */}
        <nav className="hidden xl:flex items-center space-x-0.5">
          <NavLink to="/" end className={navLinkClass}>
            {t('nav_home')}
          </NavLink>
          <NavLink to="/find-blood" className={navLinkClass}>
            {t('nav_find_blood')}
          </NavLink>
          <NavLink to="/blood-map" className={navLinkClass}>
            {t('nav_blood_map')}
          </NavLink>
          <NavLink to="/camps" className={navLinkClass}>
            {t('nav_camps')}
          </NavLink>
          <NavLink to="/awareness" className={navLinkClass}>
            {t('nav_awareness')}
          </NavLink>
          <NavLink to="/organ" className={navLinkClass}>
            {t('nav_organ_portal')}
          </NavLink>
          <NavLink to="/verification" className={navLinkClass}>
            {t('nav_verification')}
          </NavLink>
          <NavLink to="/hospital" className={navLinkClass}>
            {t('nav_hospital_center')}
          </NavLink>
        </nav>

        {/* Right Action Buttons */}
        <div className="hidden sm:flex items-center space-x-2 shrink-0">
          {/* Emergency Request Shortcut */}
          <Link
            to="/emergency-request"
            className="flex items-center space-x-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-2.5 py-2 rounded-lg shadow-sm whitespace-nowrap transition-all shadow-red-900/30 active:scale-95"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-200" />
            <span className="hidden xl:inline">Emergency Request</span>
            <span className="xl:hidden">Emergency</span>
          </Link>

          {/* User state */}
          {user ? (
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-800">
              <Link
                to={user.role === 'donor' ? '/donor' : user.role === 'admin' ? '/admin' : '/hospital'}
                className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-700"
              >
                <User className="w-3.5 h-3.5 text-red-400" />
                <span>{user.full_name?.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-800">
              <Link
                to="/login"
                className="text-xs font-semibold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
              >
                {t('nav_login')}
              </Link>
              <Link
                to="/register"
                className="text-xs font-bold bg-slate-800 hover:bg-slate-700 text-red-400 hover:text-red-300 border border-slate-700 px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors"
              >
                {t('nav_register')}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex xl:hidden items-center space-x-2">
          <Link
            to="/emergency-request"
            className="sm:hidden bg-red-600 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center space-x-1"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>SOS</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-800 border border-slate-700"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-slate-900 border-b border-slate-800 px-4 py-4 space-y-3">
          <nav className="space-y-1">
            <NavLink
              to="/"
              end
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_home')}</span>
            </NavLink>
            <NavLink
              to="/find-blood"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_find_blood')}</span>
            </NavLink>
            <NavLink
              to="/blood-map"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_blood_map')}</span>
            </NavLink>
            <NavLink
              to="/camps"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_camps')}</span>
            </NavLink>
            <NavLink
              to="/awareness"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_awareness')}</span>
            </NavLink>
            <NavLink
              to="/organ"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_organ_portal')}</span>
            </NavLink>
            <NavLink
              to="/verification"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_verification')}</span>
            </NavLink>
            <NavLink
              to="/hospital"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <span>{t('nav_hospital_center')}</span>
            </NavLink>
          </nav>

          <div className="pt-3 border-t border-slate-800 flex flex-col space-y-2">
            {user ? (
              <>
                <Link
                  to={user.role === 'donor' ? '/donor' : '/hospital'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2 bg-slate-800 text-white rounded-lg text-xs font-bold"
                >
                  Dashboard ({user.full_name})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center py-2 bg-slate-800/60 text-slate-400 hover:text-white rounded-lg text-xs"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 bg-slate-800 text-white rounded-lg text-xs font-bold"
                >
                  {t('nav_login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 bg-red-600 text-white rounded-lg text-xs font-bold"
                >
                  {t('nav_register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
