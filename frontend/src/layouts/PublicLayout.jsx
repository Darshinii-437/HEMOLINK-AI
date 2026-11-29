import React from 'react';
import { Outlet } from 'react-router-dom';
import PublicNavbar from '../components/common/PublicNavbar';
import PublicFooter from '../components/common/PublicFooter';
import Toast from '../components/common/Toast';
import { useApp } from '../context/AppContext';

export default function PublicLayout() {
  const { highContrast } = useApp();

  return (
    <div className={`min-h-screen flex flex-col bg-slate-50 text-slate-800 ${highContrast ? 'contrast-125' : ''}`}>
      <PublicNavbar />
      
      <main className="flex-1 w-full mx-auto">
        <Outlet />
      </main>

      <PublicFooter />
      <Toast />
    </div>
  );
}
