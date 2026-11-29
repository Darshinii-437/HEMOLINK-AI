import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  Info,
  HelpCircle,
  Activity,
  ArrowRight
} from 'lucide-react';
import { api } from '../../services/api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = [
  { id: 'RBC', label: 'Red Blood Cells (RBC / PRBC)', supported: true },
  { id: 'Whole Blood', label: 'Whole Blood', supported: false },
  { id: 'Platelets', label: 'Platelets', supported: false },
  { id: 'Plasma', label: 'Fresh Frozen Plasma (FFP)', supported: false },
  { id: 'Cryoprecipitate', label: 'Cryoprecipitate', supported: false }
];

export default function CompatibilityPage() {
  const [recipientGroup, setRecipientGroup] = useState('O+');
  const [donorGroup, setDonorGroup] = useState('O-');
  const [component, setComponent] = useState('RBC');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [matrixData, setMatrixData] = useState(null);

  const performCheck = async () => {
    setLoading(true);
    try {
      const data = await api.checkCompatibility({
        recipient_blood_group: recipientGroup,
        donor_blood_group: donorGroup,
        component: component
      });
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    performCheck();
    api.getCompatibilityMatrix()
      .then(setMatrixData)
      .catch(console.error);
  }, [recipientGroup, donorGroup, component]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Title */}
      <div>
        <div className="flex items-center space-x-2 text-emerald-600 font-semibold text-xs uppercase tracking-wider mb-1">
          <Activity className="w-4 h-4" />
          <span>Clinical Decision Support</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Blood Component Compatibility Assist
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Standardized ABO/Rh(D) Red Blood Cell compatibility modeling and recipient antibody profiling.
        </p>
      </div>

      {/* Prominent Medical Warning Box */}
      <div className="bg-rose-50 border-2 border-rose-300 rounded-xl p-4 shadow-xs">
        <div className="flex items-start space-x-3">
          <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900 space-y-1">
            <p className="font-bold uppercase tracking-wider text-rose-800">
              Mandatory Clinical Transfusion Protocol Notice
            </p>
            <p className="leading-relaxed">
              This module provides algorithmic decision-support based solely on standard ABO/Rh(D) antigen rules for
              Red Blood Cells (RBC). It is <strong>NOT</strong> an authorization to transfuse. Qualified blood-bank and
              clinical staff must independently verify patient ABO/Rh, perform antibody screening, crossmatching, and
              physical inspection prior to issuing blood.
            </p>
          </div>
        </div>
      </div>

      {/* Input Selection Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Recipient Blood Group */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Recipient Patient Blood Group
            </label>
            <div className="grid grid-cols-4 gap-2">
              {BLOOD_GROUPS.map((bg) => (
                <button
                  type="button"
                  key={`rec-${bg}`}
                  onClick={() => setRecipientGroup(bg)}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    recipientGroup === bg
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          {/* Component Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Blood Component
            </label>
            <div className="space-y-1.5">
              {COMPONENTS.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setComponent(c.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg border text-left transition-all ${
                    component === c.id
                      ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{c.label}</span>
                  {!c.supported && (
                    <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-normal">
                      Unsupported
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Donor Blood Group */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Candidate Donor Blood Group
            </label>
            <div className="grid grid-cols-4 gap-2">
              {BLOOD_GROUPS.map((bg) => (
                <button
                  type="button"
                  key={`don-${bg}`}
                  onClick={() => setDonorGroup(bg)}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    donorGroup === bg
                      ? 'bg-red-600 text-white border-red-600 shadow-sm'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Result Card */}
      {result && (
        <div className={`rounded-xl border p-6 shadow-sm space-y-4 ${
          !result.supported
            ? 'bg-amber-50 border-amber-300'
            : result.is_compatible
            ? 'bg-emerald-50/50 border-emerald-300'
            : 'bg-rose-50/50 border-rose-300'
        }`}>
          
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              {!result.supported ? (
                <AlertTriangle className="w-8 h-8 text-amber-600" />
              ) : result.is_compatible ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              ) : (
                <XCircle className="w-8 h-8 text-rose-600" />
              )}
              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-slate-500">
                  Lookup Evaluation:
                </span>
                <h2 className={`text-xl font-bold ${
                  !result.supported
                    ? 'text-amber-800'
                    : result.is_compatible
                    ? 'text-emerald-800'
                    : 'text-rose-800'
                }`}>
                  {result.compatibility_type}
                </h2>
              </div>
            </div>

            <div className="text-right text-xs">
              <span className="text-slate-400">Pairing:</span>{' '}
              <span className="font-mono font-bold text-slate-800">
                Donor {result.donor_blood_group} → Recipient {result.recipient_blood_group}
              </span>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-xs border border-slate-200 rounded-lg p-4 text-xs space-y-2">
            <p className="text-slate-800 font-medium leading-relaxed">{result.explanation}</p>
            <p className="text-slate-500 text-[11px] font-mono">{result.antibody_antigen_details}</p>
          </div>

          {result.supported && result.compatible_donor_groups_for_recipient?.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                All Eligible RBC Donor Groups for {result.recipient_blood_group} Recipient:
              </p>
              <div className="flex flex-wrap gap-2">
                {result.compatible_donor_groups_for_recipient.map((g) => (
                  <div
                    key={g.blood_group}
                    className={`px-3 py-1.5 rounded-lg border text-xs flex items-center space-x-2 ${
                      g.blood_group === donorGroup
                        ? 'bg-blue-600 text-white border-blue-600 font-bold'
                        : 'bg-white text-slate-800 border-slate-200'
                    }`}
                  >
                    <span className="font-mono font-bold">{g.blood_group}</span>
                    <span className="text-[10px] opacity-80">({g.notes})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* Educational Matrix Reference */}
      {matrixData && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              ABO/Rh(D) Red Blood Cell Clinical Reference Matrix
            </h3>
            <span className="text-xs text-slate-500">Universal RBC Donor: <strong className="text-red-600">O-</strong></span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="p-2.5 font-bold">Recipient Group</th>
                  <th className="p-2.5 font-bold">RBC Antigens</th>
                  <th className="p-2.5 font-bold">Plasma Antibodies</th>
                  <th className="p-2.5 font-bold">Compatible RBC Donors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(matrixData.supported_rules).map(([rec, donors]) => {
                  const profile = matrixData.antigen_profiles[rec] || {};
                  return (
                    <tr
                      key={rec}
                      className={recipientGroup === rec ? 'bg-blue-50/50 font-semibold' : 'hover:bg-slate-50'}
                    >
                      <td className="p-2.5 font-mono font-bold text-slate-900">{rec}</td>
                      <td className="p-2.5 text-slate-700">{profile.antigens || '-'}</td>
                      <td className="p-2.5 text-slate-700">{profile.antibodies || '-'}</td>
                      <td className="p-2.5 font-mono text-slate-800">
                        {donors.join(', ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
