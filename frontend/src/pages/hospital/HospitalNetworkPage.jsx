import React, { useState, useEffect } from 'react';
import { Network, Building2, Droplet, ShieldCheck, ShieldAlert, Phone, Mail, MapPin, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';

export default function HospitalNetworkPage() {
  const [networkData, setNetworkData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');

  const loadNetwork = async () => {
    setLoading(true);
    try {
      const data = await api.getHospitalNetwork();
      setNetworkData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNetwork();
  }, []);

  const filteredFacilities = networkData?.facilities?.filter((f) => {
    if (typeFilter === 'all') return true;
    return f.facility_type === typeFilter;
  }) || [];

  return (
    <div className="space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Network className="w-4 h-4" />
            <span>Regional Healthcare Directory</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Hospital & Blood Bank Network
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified partner institutions participating in cross-facility emergency blood component coordination.
          </p>
        </div>

        <button
          onClick={loadNetwork}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
        </button>
      </div>

      {/* Network Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Total Network Facilities</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{networkData?.network_count ?? '--'}</p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Network className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Partner Hospitals</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{networkData?.hospitals_count ?? '--'}</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Regional Blood Banks</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{networkData?.blood_banks_count ?? '--'}</p>
          </div>
          <div className="p-3 bg-red-50 text-red-600 rounded-lg">
            <Droplet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Type Filter Buttons */}
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setTypeFilter('all')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            typeFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          All Facilities
        </button>
        <button
          onClick={() => setTypeFilter('hospital')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            typeFilter === 'hospital'
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Hospitals Only
        </button>
        <button
          onClick={() => setTypeFilter('blood_bank')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            typeFilter === 'blood_bank'
              ? 'bg-red-600 text-white border-red-600'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Blood Banks Only
        </button>
      </div>

      {/* Facilities Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredFacilities.map((fac) => (
          <div
            key={fac.id}
            className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-sm text-slate-900">{fac.name}</h3>
                {fac.is_verified ? (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 shrink-0">
                    <ShieldAlert className="w-3 h-3 text-amber-600" />
                    <span>Unverified</span>
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-1.5 text-xs text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{fac.address}, {fac.city}, {fac.state}</span>
              </div>

              <div className="text-[11px] text-slate-500 space-y-1 pt-1">
                <div className="flex items-center space-x-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{fac.contact_phone}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{fac.contact_email}</span>
                </div>
              </div>
            </div>

            {/* Inventory Snapshot for this facility */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-slate-50 rounded-lg">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Available</span>
                <span className="font-bold text-slate-900">{fac.total_available_units} Units</span>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Near Expiry</span>
                <span className="font-bold text-amber-700">{fac.near_expiry_units} Units</span>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
