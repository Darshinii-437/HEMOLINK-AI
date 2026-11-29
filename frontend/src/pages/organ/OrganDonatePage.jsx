import React, { useState } from 'react';
import {
  Heart,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  Mail,
  MapPin,
  Download,
  Printer,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { organService } from '../../services/organService';
import { useApp } from '../../context/AppContext';

export default function OrganDonatePage() {
  const { user, showToast } = useApp();

  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    age: 26,
    blood_group: user?.blood_group || 'O+',
    phone: user?.phone || '',
    email: user?.email || '',
    city: user?.city || 'Chennai',
    state: user?.state || 'Tamil Nadu',
    organs_pledged: 'ALL',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    family_informed: true,
  });

  const [selectedOrgans, setSelectedOrgans] = useState({
    Heart: true,
    Lungs: true,
    Kidneys: true,
    Liver: true,
    Pancreas: true,
    Corneas: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [pledgeResult, setPledgeResult] = useState(null);

  const toggleOrgan = (organ) => {
    setSelectedOrgans((prev) => ({ ...prev, [organ]: !prev[organ] }));
  };

  const handleSelectAll = (selectAll) => {
    const updated = {};
    Object.keys(selectedOrgans).forEach((k) => {
      updated[k] = selectAll;
    });
    setSelectedOrgans(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.family_informed) {
      setError('Under NOTTO guidelines, family consent and awareness are required.');
      return;
    }

    const organsList = Object.keys(selectedOrgans).filter((k) => selectedOrgans[k]);
    if (organsList.length === 0) {
      setError('Please select at least one organ or tissue to pledge.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        ...formData,
        organs_pledged: organsList.length === Object.keys(selectedOrgans).length ? 'ALL' : organsList.join(', '),
      };
      const res = await organService.createPledge(payload);
      const pledgeObj = res.pledge || res;
      setPledgeResult({
        ...pledgeObj,
        pledge_id: pledgeObj.pledge_code || pledgeObj.pledge_id || 'NOTTO-PLG-8921',
      });
      showToast('Organ donation pledge officially registered!', 'success');
    } catch (err) {
      setError(err.message || 'Failed to submit pledge.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
          <Heart className="w-6 h-6" />
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800">
          Official Organ Donor Pledge Registration
        </h1>
        <p className="text-xs text-slate-500 max-w-lg mx-auto">
          Pledge your organs under the National Organ & Tissue Transplant Organisation (NOTTO) framework. Receive your digital verified pledge card.
        </p>
      </div>

      {pledgeResult ? (
        /* Digital Donor Card Display */
        <div className="space-y-6">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-lg font-bold text-emerald-900">Pledge Successfully Registered!</h2>
            <p className="text-xs text-emerald-700 max-w-md mx-auto">
              Your pledge reference has been logged. Show your digital card below or keep a copy with your identification documents.
            </p>
          </div>

          {/* Card Component */}
          <div className="max-w-md mx-auto bg-gradient-to-br from-emerald-800 via-teal-800 to-slate-900 text-white rounded-3xl p-6 shadow-2xl border-2 border-emerald-400/30 relative overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-emerald-600/50">
              <div className="flex items-center space-x-2">
                <Heart className="w-5 h-5 text-emerald-400 fill-emerald-400" />
                <span className="font-extrabold text-xs tracking-wider uppercase">
                  Official Donor Card
                </span>
              </div>
              <span className="text-[10px] font-mono bg-emerald-700/60 px-2 py-0.5 rounded text-emerald-200">
                {pledgeResult.pledge_id || 'NOTTO-PLG-8921'}
              </span>
            </div>

            <div className="py-5 space-y-3">
              <div>
                <p className="text-[10px] text-emerald-300 uppercase tracking-wider">Donor Full Name</p>
                <p className="text-lg font-extrabold">{pledgeResult.full_name || formData.full_name}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-[10px] text-emerald-300 uppercase tracking-wider">Blood Group</p>
                  <p className="font-bold">{pledgeResult.blood_group || formData.blood_group}</p>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-300 uppercase tracking-wider">City / State</p>
                  <p className="font-bold">{formData.city}, {formData.state}</p>
                </div>
              </div>

              <div>
                <p className="text-[10px] text-emerald-300 uppercase tracking-wider">Organs Pledged</p>
                <p className="text-xs font-semibold text-emerald-100">
                  {pledgeResult.organs_pledged || 'Heart, Lungs, Liver, Kidneys, Corneas'}
                </p>
              </div>

              <div className="pt-2 border-t border-emerald-700/50 text-[10px] text-emerald-200/80">
                Emergency Contact: {formData.emergency_contact_name || 'Next of Kin'} ({formData.emergency_contact_phone || formData.phone})
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-emerald-600/50 text-[9px] text-emerald-300">
              <span>LIFE-LINK Transplant Network</span>
              <span>THOTA Act 1994 Compliant</span>
            </div>
          </div>

          <div className="flex justify-center space-x-3">
            <button
              onClick={handlePrint}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center space-x-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Donor Card</span>
            </button>
            <button
              onClick={() => setPledgeResult(null)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-all"
            >
              Register Another Pledge
            </button>
          </div>
        </div>
      ) : (
        /* Pledge Registration Form */
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Personal Details */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <User className="w-4 h-4 text-emerald-600" />
              <span>Donor Identification</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Legal Name (as per Govt ID)
                </label>
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="e.g. Anandha Kumar"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Age (Min 18 years)
                </label>
                <input
                  type="number"
                  min="18"
                  max="90"
                  required
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || 18 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Blood Group
                </label>
                <select
                  value={formData.blood_group}
                  onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="donor@example.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City / Town
                </label>
                <input
                  type="text"
                  required
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="Chennai"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  State
                </label>
                <input
                  type="text"
                  required
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="Tamil Nadu"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Organs Selection */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                <Heart className="w-4 h-4 text-rose-600" />
                <span>Organs & Tissues You Wish to Pledge</span>
              </h2>
              <div className="flex space-x-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleSelectAll(true)}
                  className="text-emerald-600 hover:underline font-bold"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => handleSelectAll(false)}
                  className="text-slate-400 hover:underline"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {Object.keys(selectedOrgans).map((organ) => (
                <label
                  key={organ}
                  className={`p-3 rounded-xl border flex items-center space-x-3 cursor-pointer transition-all ${
                    selectedOrgans[organ]
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedOrgans[organ]}
                    onChange={() => toggleOrgan(organ)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span className="text-xs">{organ}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Next of Kin & Legal Consent */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Phone className="w-4 h-4 text-blue-600" />
              <span>Next-of-Kin Emergency Details</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Next-of-Kin Full Name (Spouse / Parent / Sibling)
                </label>
                <input
                  type="text"
                  required
                  value={formData.emergency_contact_name}
                  onChange={(e) =>
                    setFormData({ ...formData, emergency_contact_name: e.target.value })
                  }
                  placeholder="e.g. S. Meenakshi (Spouse)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Next-of-Kin Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={formData.emergency_contact_phone}
                  onChange={(e) =>
                    setFormData({ ...formData, emergency_contact_phone: e.target.value })
                  }
                  placeholder="+91 94441 23456"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-start space-x-3 p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={formData.family_informed}
                  onChange={(e) =>
                    setFormData({ ...formData, family_informed: e.target.checked })
                  }
                  className="w-4 h-4 text-emerald-600 rounded mt-0.5 shrink-0"
                />
                <span className="text-xs text-emerald-900 leading-relaxed">
                  <strong>Statutory Family Consent Declaration:</strong> I confirm that I have informed my next-of-kin about my wish to pledge my organs upon brain death. I understand that under the Transplantation of Human Organs Act 1994, the legal consent of the family remains mandatory at the time of hospital authorization.
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center space-x-2"
            >
              {submitting ? (
                <span>Registering Pledge...</span>
              ) : (
                <>
                  <span>Sign & Register Official Pledge</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
