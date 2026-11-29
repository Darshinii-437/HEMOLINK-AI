import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  HeartHandshake,
  Droplet,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  AlertTriangle,
  Clock,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function AwarenessPage() {
  const { t, language } = useApp();
  const [activeTab, setActiveTab] = useState('compatibility'); // 'compatibility' | 'eligibility' | 'myths' | 'organs'
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const bloodCompatibilityMatrix = [
    { recipient: 'O-', canReceive: ['O-'], canDonateTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], badge: 'Universal RBC Donor' },
    { recipient: 'O+', canReceive: ['O-', 'O+'], canDonateTo: ['O+', 'A+', 'B+', 'AB+'], badge: 'Most Common' },
    { recipient: 'A-', canReceive: ['O-', 'A-'], canDonateTo: ['A-', 'A+', 'AB-', 'AB+'], badge: 'High Demand' },
    { recipient: 'A+', canReceive: ['O-', 'O+', 'A-', 'A+'], canDonateTo: ['A+', 'AB+'], badge: 'Common' },
    { recipient: 'B-', canReceive: ['O-', 'B-'], canDonateTo: ['B-', 'B+', 'AB-', 'AB+'], badge: 'Rare Group' },
    { recipient: 'B+', canReceive: ['O-', 'O+', 'B-', 'B+'], canDonateTo: ['B+', 'AB+'], badge: 'High Asian Prevalence' },
    { recipient: 'AB-', canReceive: ['O-', 'A-', 'B-', 'AB-'], canDonateTo: ['AB-', 'AB+'], badge: 'Very Rare' },
    { recipient: 'AB+', canReceive: ['All Groups'], canDonateTo: ['AB+'], badge: 'Universal RBC Recipient' },
  ];

  const donationFrequencies = [
    {
      component: 'Whole Blood',
      cooldown: '90 Days (Men) / 120 Days (Women)',
      timeRequired: '30 - 45 Minutes',
      volume: '350 - 450 mL',
      description: 'Standard voluntary donation. Separated into packed red cells, platelets, and plasma to help up to 3 patients.',
    },
    {
      component: 'Platelets (Apheresis)',
      cooldown: '14 Days (Up to 24x/year)',
      timeRequired: '60 - 90 Minutes',
      volume: '200 - 400 mL',
      description: 'Collected via an apheresis machine that returns red cells and plasma back to the donor. Crucial for cancer and leukemia patients.',
    },
    {
      component: 'Plasma (Plasmapheresis)',
      cooldown: '28 Days',
      timeRequired: '45 - 60 Minutes',
      volume: '500 - 800 mL',
      description: 'Used for clotting factors, burn trauma resuscitation, and specialized immunoglobulin therapies.',
    },
  ];

  const mythsAndFacts = [
    {
      myth: "Donating blood makes you physically weak and reduces your immunity.",
      fact: "FALSE. Your body replaces the lost fluid volume within 24 to 48 hours. Red blood cells are naturally regenerated within 4 to 6 weeks. Blood donation actually stimulates fresh bone marrow hematopoiesis.",
    },
    {
      myth: "I could contract an infectious disease like HIV or Hepatitis by donating.",
      fact: "FALSE. All needles, tubing, and blood collection bags are 100% sterile, single-use, factory-sealed, and incinerated immediately after use. It is physically impossible to contract infections from donating.",
    },
    {
      myth: "Vegetarians have lower hemoglobin and cannot donate blood.",
      fact: "FALSE. Dietary preference does not bar donation. As long as your hemoglobin measures at least 12.5 g/dL and you meet general health guidelines, vegetarian donors can safely donate.",
    },
    {
      myth: "Organ donation disfigures or delays the deceased donor's body for funeral rites.",
      fact: "FALSE. Organ and tissue retrieval is performed by specialized transplant surgical teams under strict operating room protocols. Incisions are professionally closed with surgical care, permitting open-casket ceremonies without delay.",
    },
    {
      myth: "Religious beliefs forbid organ and blood donation.",
      fact: "FALSE. All major world religions (Hinduism, Christianity, Islam, Buddhism, Jainism, Sikhism, Judaism) consider voluntary blood and organ donation as the highest act of selfless humanitarian compassion (Daan).",
    },
    {
      myth: "Doctors won't try as hard to save me if I have pledged as an organ donor.",
      fact: "FALSE. The medical team treating a critical patient is completely distinct from the transplant retrieval team. Organ donation is only evaluated after independent brain-death certification by a certified 4-physician panel.",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-100 text-purple-700 border border-purple-200">
          <BookOpen className="w-3 h-3 text-purple-600" />
          <span>Verified Educational Knowledgebase</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {t('awareness_title')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-3xl">
          {t('awareness_subtitle')}
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('compatibility')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'compatibility'
              ? 'bg-red-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Droplet className="w-3.5 h-3.5" />
          <span>{t('tab_compatibility')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('eligibility')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'eligibility'
              ? 'bg-red-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{t('tab_eligibility')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('myths')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'myths'
              ? 'bg-red-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{t('tab_myths')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('organs')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'organs'
              ? 'bg-red-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>{t('tab_organ_awareness')}</span>
        </button>
      </div>

      {/* Tab 1: Blood Compatibility Matrix */}
      {activeTab === 'compatibility' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  ABO / Rh(D) Red Blood Cell Compatibility Matrix
                </h3>
                <p className="text-xs text-slate-500">
                  Preliminary reference chart based on circulating antibodies and red cell surface antigens.
                </p>
              </div>
              <Link
                to="/compatibility"
                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center space-x-1"
              >
                <span>Interactive Compatibility Assist</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Recipient Group</th>
                    <th className="py-3 px-4">Can Receive RBC From</th>
                    <th className="py-3 px-4">Can Donate RBC To</th>
                    <th className="py-3 px-4">Clinical Significance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bloodCompatibilityMatrix.map((item) => (
                    <tr key={item.recipient} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-mono font-bold text-xs">
                          {item.recipient}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                        {item.canReceive.join(', ')}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {item.canDonateTo.join(', ')}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                          {item.badge}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 leading-relaxed border border-slate-200">
              ⚠️ <strong>Note on Plasma Compatibility:</strong> Plasma compatibility operates in direct inverse to RBC compatibility. <strong>AB+</strong> is the Universal Plasma Donor (plasma contains no Anti-A or Anti-B antibodies), while <strong>O-</strong> is the Universal Plasma Recipient.
            </div>
          </div>

          {/* Donation Cooldown & Frequencies */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Donation Frequencies & Physiological Recovery
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {donationFrequencies.map((f) => (
                <div key={f.component} className="p-4 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                  <span className="text-xs font-bold text-red-600 font-mono uppercase tracking-wider">
                    {f.component}
                  </span>
                  <div className="text-xs space-y-1">
                    <p><strong className="text-slate-800">Minimum Interval:</strong> {f.cooldown}</p>
                    <p><strong className="text-slate-800">Procedure Time:</strong> {f.timeRequired}</p>
                    <p><strong className="text-slate-800">Standard Volume:</strong> {f.volume}</p>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1 border-t border-slate-200">
                    {f.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Donor Eligibility Criteria */}
      {activeTab === 'eligibility' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              National Blood Transfusion Council Eligibility Standards
            </h3>
            <p className="text-xs text-slate-500">
              Statutory clinical criteria to protect both voluntary donor wellness and recipient transfusion safety.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Criteria Column 1 */}
            <div className="space-y-4">
              <div className="flex items-start space-x-3 p-3.5 bg-slate-50 rounded-xl">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 text-sm">Age Requirements</strong>
                  <p className="text-slate-500 mt-0.5">Must be between 18 and 65 years of age. First-time donors typically accepted up to 60 years.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3.5 bg-slate-50 rounded-xl">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 text-sm">Weight & Vital Signs</strong>
                  <p className="text-slate-500 mt-0.5">Minimum weight: 45 kg (350 mL bag) or 55 kg (450 mL bag). Blood pressure: Systolic 100-140, Diastolic 60-90 mmHg.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3.5 bg-slate-50 rounded-xl">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 text-sm">Hemoglobin Level</strong>
                  <p className="text-slate-500 mt-0.5">Hemoglobin must measure at least 12.5 g/dL on finger-prick spectrophotometry screening.</p>
                </div>
              </div>
            </div>

            {/* Criteria Column 2: Temporary Deferrals */}
            <div className="space-y-4">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                <strong className="text-amber-900 text-sm flex items-center space-x-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Temporary Deferral Periods</span>
                </strong>
                <ul className="list-disc list-inside space-y-1 text-amber-800 text-[11px] leading-relaxed">
                  <li><strong>Tattoos or Body Piercings:</strong> Defer for 6 to 12 months.</li>
                  <li><strong>Major Surgery / Blood Transfusion:</strong> Defer for 12 months.</li>
                  <li><strong>Dental Extractions or Minor Procedures:</strong> Defer for 3 to 7 days.</li>
                  <li><strong>Recent Antibiotics / Fever:</strong> Defer until 48 hours symptom-free.</li>
                  <li><strong>Alcohol Consumption:</strong> Defer for 24 hours prior to donation.</li>
                  <li><strong>Pregnancy & Lactation:</strong> Defer through pregnancy and 12 months post-delivery.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-2 text-center">
            <Link
              to="/camps"
              className="inline-flex items-center space-x-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors"
            >
              <span>Find a Local Donation Drive Today</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Tab 3: Myths vs. Facts */}
      {activeTab === 'myths' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <div className="border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Debunking Myths Around Blood & Organ Donation
              </h3>
              <p className="text-xs text-slate-500">
                Medical facts addressing common misconceptions, fears, and cultural hesitation.
              </p>
            </div>

            <div className="space-y-3">
              {mythsAndFacts.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-xl overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      className="w-full text-left p-4 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-xs font-bold text-slate-800 transition-colors"
                    >
                      <span className="flex items-center space-x-2">
                        <span className="text-red-600 font-mono">Myth {idx + 1}:</span>
                        <span>"{item.myth}"</span>
                      </span>
                      {isOpen ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                    </button>

                    {isOpen && (
                      <div className="p-4 bg-white text-xs text-slate-600 leading-relaxed border-t border-slate-200 space-y-1">
                        <span className="text-emerald-700 font-bold block text-[11px] uppercase tracking-wider">
                          Verified Medical Fact:
                        </span>
                        <p>{item.fact}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Organ Donation & Green Corridor */}
      {activeTab === 'organs' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                The Science of Organ Donation & Green Corridor Transit
              </h3>
              <p className="text-xs text-slate-500">
                How rapid cross-hospital logistics, cold ischemia management, and citizen pledges save end-stage organ failure patients.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed">
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-slate-900">What Organs Can Be Donated?</h4>
                <p className="text-slate-600">
                  A single brain-dead organ donor can save up to <strong>8 lives</strong> and enhance over <strong>50 lives</strong> through tissue donation:
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">🫀 Heart (Max 4-6 hrs)</div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">🫁 Lungs (Max 6-8 hrs)</div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">🩸 Liver (Max 8-12 hrs)</div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">🩺 Kidneys (Max 24-36 hrs)</div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">👁️ Corneas (Sight restoration)</div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">🦴 Bone & Skin Tissues</div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-sm text-slate-900">What is a Green Corridor?</h4>
                <p className="text-slate-600">
                  A <strong>Green Corridor</strong> is a synchronized, demarcated transit route established by traffic police and healthcare authorities to transport a retrieved donor organ between hospitals or to an airport in record time without stopping at red lights or getting ensnared in traffic jams.
                </p>
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-1 text-[11px]">
                  <strong>HEMO LINK Green Corridor Tracker:</strong>
                  <p>Our platform interfaces police control rooms, tracking cold-chain temperature (4°C) and estimated arrival time directly on our live tracking dashboard.</p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-3">
              <Link
                to="/organ/donate"
                className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors shadow-xs"
              >
                Pledge Your Organs Online (NOTTO)
              </Link>
              <Link
                to="/organ/transport"
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors"
              >
                View Live Transport Tracker
              </Link>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
