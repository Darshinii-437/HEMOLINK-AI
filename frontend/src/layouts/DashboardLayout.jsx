import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { api } from '../services/api';

export default function DashboardLayout() {
  const [facilities, setFacilities] = useState([]);
  const [activeFacilityId, setActiveFacilityId] = useState(null); // null = system wide
  const [loadingFacilities, setLoadingFacilities] = useState(true);

  useEffect(() => {
    api.getFacilities()
      .then((data) => {
        setFacilities(Array.isArray(data) ? data : (data?.facilities || []));
        setLoadingFacilities(false);
      })
      .catch((err) => {
        console.error('Failed to load facilities list', err);
        setFacilities([]);
        setLoadingFacilities(false);
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        activeFacilityId={activeFacilityId}
        onFacilityChange={setActiveFacilityId}
        facilities={facilities}
      />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto overflow-x-hidden">
          <ErrorBoundary>
            <Outlet context={{ activeFacilityId, setActiveFacilityId, facilities, loadingFacilities }} />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
