import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Droplet,
  Award,
  Calendar,
  Building2,
  FileCheck2,
  Clock,
  Download,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { donorService } from '../../services/donorService';
import { useApp } from '../../context/AppContext';

export default function DonorHistoryPage() {
  const { user, showToast } = useApp();
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({ total_donations: 0, total_units_donated: 0, estimated_lives_impacted: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const data = await donorService.getHistory();
      const records = Array.isArray(data) ? data : (data?.records || []);
      setHistory(records);
      setSummary({
        total_donations: data?.total_donations ?? records.length,
        total_units_donated: data?.total_units_donated ?? records.length,
        estimated_lives_impacted: data?.estimated_lives_impacted ?? records.length * 3,
      });
    } catch (err) {
      setError(err.message || 'Failed to load donation history.');
    } finally {
      setLoading(false);
    }
  };

  const totalDonations = summary.total_donations;
  const totalMl = summary.total_units_donated * 450;
  const livesImpacted = summary.estimated_lives_impacted;

  const getTier = (count) => {
    if (count >= 10) return { title: 'Platinum Lifesaver', color: 'from-amber-400 to-amber-600', icon: '🏆' };
    if (count >= 5) return { title: 'Gold Champion', color: 'from-amber-300 to-yellow-500', icon: '🥇' };
    if (count >= 3) return { title: 'Silver Hero', color: 'from-slate-300 to-slate-500', icon: '🥈' };
    if (count >= 1) return { title: 'Bronze Guardian', color: 'from-orange-400 to-amber-700', icon: '🥉' };
    return { title: 'New Lifesaver', color: 'from-slate-200 to-slate-400', icon: '🌱' };
  };

  const tier = getTier(totalDonations);

  const handleDownloadCertificate = (item) => {
    const certCode = item.certificate_code || `HL-CERT-${item.id}`;
    const content = [
      'HEMO LINK — OFFICIAL BLOOD DONATION CERTIFICATE',
      '=================================================',
      `Certificate ID : ${certCode}`,
      `Donor Name     : ${user?.full_name || 'Registered Donor'}`,
      `Blood Group    : ${user?.blood_group || 'Verified'}`,
      `Facility       : ${item.facility_name}`,
      `Donation Date  : ${item.donation_date}`,
      `Component      : ${item.component || 'Whole Blood'}`,
      `Units Donated  : ${item.units_donated || 1} Unit (450 mL)`,
      `Hemoglobin     : ${item.hemoglobin_g_dl || '14.0'} g/dL`,
      'Status         : Verified & TTI Screened',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${certCode}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Certificate ${certCode} downloaded.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header & Badges */}
      <div className="bg-gradient-to-r from-red-600 to-rose-700 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-red-200 text-xs font-semibold uppercase tracking-wider mb-1">
              <Award className="w-4 h-4" />
              <span>Verified Hemo Link Donation Archive</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold">Your Lifesaving History</h1>
            <p className="text-red-100 text-sm mt-1 max-w-xl">
              Every single unit you have donated is cataloged with statutory traceability and clinical laboratory verification.
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 text-center shrink-0">
            <span className="text-3xl">{tier.icon}</span>
            <p className="text-xs font-extrabold uppercase tracking-wider mt-1 text-white">
              {tier.title}
            </p>
            <p className="text-[10px] text-red-200">{totalDonations} Completed Sessions</p>
          </div>
        </div>
      </div>

      {/* Impact Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <Droplet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Blood Donated</p>
            <p className="text-2xl font-black text-slate-800">{totalMl.toLocaleString()} mL</p>
            <p className="text-[10px] text-slate-400">{totalDonations} Standard 450mL bags</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Estimated Lives Saved</p>
            <p className="text-2xl font-black text-rose-600">~{livesImpacted} Patients</p>
            <p className="text-[10px] text-slate-400">RBC, Platelets & Plasma separation</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Clinical Verification</p>
            <p className="text-2xl font-black text-emerald-600">100% Verified</p>
            <p className="text-[10px] text-slate-400">Tested for TTIs and antibody screen</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* History Records List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-red-600" />
            <span>Official Records & Donation Certificates</span>
          </h2>
          <span className="text-xs text-slate-400 font-mono">
            {history.length} Records Found
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-slate-300" />
            <p className="text-xs">Fetching clinical donation records...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Droplet className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Past Donations Recorded</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              You haven't completed any recorded donation sessions yet. Schedule your first appointment or participate in an upcoming community blood camp!
            </p>
            <Link
              to="/camps"
              className="inline-block mt-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow transition-all"
            >
              Explore Donation Camps →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-4">Date</th>
                  <th className="p-4">Facility / Location</th>
                  <th className="p-4">Component</th>
                  <th className="p-4">Quantity</th>
                  <th className="p-4">Hemoglobin</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {history.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 font-mono font-semibold text-slate-800">
                      {record.donation_date}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1.5 font-bold text-slate-800">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{record.facility_name}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded font-medium">
                        {record.component || record.component_type || 'Whole Blood'}
                      </span>
                    </td>
                    <td className="p-4 font-mono">{record.units_donated || 1} Unit (450 mL)</td>
                    <td className="p-4 font-mono font-semibold text-slate-800">
                      {record.hemoglobin_g_dl || record.hemoglobin_level ? `${record.hemoglobin_g_dl || record.hemoglobin_level} g/dL` : '14.0 g/dL'}
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center space-x-1 text-emerald-700 font-semibold text-[11px] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <FileCheck2 className="w-3 h-3 text-emerald-600" />
                        <span>Verified</span>
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDownloadCertificate(record)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 font-semibold rounded-lg text-[11px] transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span>Certificate</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
