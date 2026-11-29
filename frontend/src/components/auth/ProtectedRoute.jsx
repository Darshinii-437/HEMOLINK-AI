import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, Lock, ArrowRight, Home } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function getDefaultRouteForRole(role) {
  switch (role) {
    case 'donor':
      return '/donor';
    case 'hospital':
      return '/hospital';
    case 'blood_bank':
      return '/bloodbank';
    case 'admin':
      return '/admin';
    default:
      return '/';
  }
}

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, token, authChecking } = useApp();
  const location = useLocation();

  if (authChecking) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 space-y-3">
        <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          Verifying Session...
        </p>
      </div>
    );
  }

  if (!user || !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const homeRoute = getDefaultRouteForRole(user.role);
    return (
      <div className="max-w-lg mx-auto my-12 bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">
          Role Authorization Required
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          You are currently signed in as <span className="font-bold text-slate-900">{user.full_name}</span>{' '}
          (<span className="font-mono font-semibold uppercase">{user.role.replace('_', ' ')}</span>).
          This workspace requires one of the following roles:{' '}
          <span className="font-mono font-semibold">{allowedRoles.join(', ')}</span>.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link
            to={homeRoute}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors"
          >
            <span>Go to My Portal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/login"
            state={{ from: location }}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Switch Account</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Public Portal</span>
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
