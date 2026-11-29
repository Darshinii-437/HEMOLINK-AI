import React from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  ShieldCheck,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  Activity,
  Compass,
  Radio,
  BookOpen,
} from 'lucide-react';

export default function OrganInformationPage() {
  const organIschemia = [
    { organ: 'Heart', time: '4 – 6 Hours', temp: '4°C Hypothermic storage', color: 'text-rose-600 bg-rose-50 border-rose-200' },
    { organ: 'Lungs', time: '6 – 8 Hours', temp: 'Low-potassium dextran perfusion', color: 'text-blue-600 bg-blue-50 border-blue-200' },
    { organ: 'Liver', time: '8 – 12 Hours', temp: 'UW / HTK solution perfusion', color: 'text-amber-600 bg-amber-50 border-amber-200' },
    { organ: 'Pancreas', time: '12 – 18 Hours', temp: 'Cold preservation solution', color: 'text-purple-600 bg-purple-50 border-purple-200' },
    { organ: 'Kidneys', time: '24 – 36 Hours', temp: 'Pulsatile machine perfusion', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
    { organ: 'Corneas', time: 'Up to 14 Days', temp: 'Tissue preservation media', color: 'text-teal-600 bg-teal-50 border-teal-200' },
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-emerald-200 border border-white/20">
            <ShieldCheck className="w-4 h-4" />
            <span>NOTTO & National Transplant Guidelines</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">
            One Life Pledged Can Save Up to Eight Lives.
          </h1>
          <p className="text-emerald-100 text-sm leading-relaxed">
            Understand the clinical framework, statutory legal pathways, and logistics governing organ donation, brain-stem death protocols, and rapid green-corridor transport.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/organ/donate"
              className="px-5 py-2.5 bg-white text-emerald-800 font-bold text-xs rounded-xl shadow-md hover:bg-emerald-50 transition-all flex items-center space-x-2"
            >
              <Heart className="w-4 h-4 text-emerald-600" />
              <span>Pledge Your Organs Today</span>
            </Link>
            <Link
              to="/organ/transport"
              className="px-5 py-2.5 bg-emerald-800/80 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl border border-emerald-500/40 transition-all flex items-center space-x-2"
            >
              <Compass className="w-4 h-4" />
              <span>Live Green Corridor Tracker</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mandatory Statutory Medical Disclaimer */}
      <div className="bg-amber-50 border-l-4 border-amber-500 rounded-xl p-4 text-xs text-amber-900 space-y-1">
        <div className="flex items-center space-x-2 font-bold text-amber-950">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Statutory Authority & Clinical Decision Protocol</span>
        </div>
        <p>
          LIFE-LINK serves exclusively as an auxiliary logistics and communication coordination platform. All organ allocation, donor-recipient matching, histocompatibility crossmatching (HLA typing), and suitability determinations are performed strictly by official statutory bodies (NOTTO / ROTTO / SOTTO) and authorized transplant surgical teams in compliance with the Transplantation of Human Organs and Tissues Act (THOTA), 1994.
        </p>
      </div>

      {/* Cold Ischemia Clock & Biological Limits */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center space-x-2">
            <Clock className="w-5 h-5 text-emerald-600" />
            <span>The Cold Ischemia Clock: Why Seconds Count</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cold Ischemia Time (CIT) is the maximum duration an organ can remain safely outside the human body before irreversible cellular damage occurs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {organIschemia.map((item) => (
            <div
              key={item.organ}
              className={`p-4 rounded-2xl border ${item.color} shadow-xs space-y-2`}
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-base">{item.organ}</span>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/70 shadow-xs">
                  {item.time}
                </span>
              </div>
              <p className="text-[11px] opacity-80">{item.temp}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Brain Death vs Coma Clinical Distinction */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
          <Activity className="w-5 h-5 text-blue-600" />
          <span>Clinical Reality: Brain-Stem Death vs. Coma</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-800 text-sm flex items-center space-x-1.5 text-red-600">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              <span>Brain-Stem Death (Irreversible)</span>
            </h3>
            <p>
              Brain-stem death is the complete, permanent, and irreversible cessation of all brain function. The brainstem controls involuntary breathing and heartbeat. Once declared by a panel of four doctors across two tests 6 hours apart, brain death is legally and medically recognized as death. Organs remain viable only while artificial ventilator support continues.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-800 text-sm flex items-center space-x-1.5 text-blue-600">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              <span>Coma (Potentially Reversible)</span>
            </h3>
            <p>
              A coma is a deep state of unconsciousness where brain activity and electrical signals persist. Brainstem reflexes, spontaneous respiration, and pupillary responses may still be present. Patients in a coma can potentially recover. Under no circumstance can a patient in a coma ever be evaluated for organ donation.
            </p>
          </div>
        </div>
      </div>

      {/* Official NOTTO Registration Pathway */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            <span>The 3-Step Legal Pledge Pathway</span>
          </h2>
          <span className="text-xs text-emerald-600 font-bold">THOTA 1994 Framework</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
          <div className="p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">
              1
            </div>
            <p className="font-bold text-slate-800 text-sm">Register Digital Pledge</p>
            <p>
              Fill out the organ donation registry form with your verified Aadhaar/ID and emergency contact details.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">
              2
            </div>
            <p className="font-bold text-slate-800 text-sm">Discuss with Your Family</p>
            <p>
              Crucial step: In India, final consent is legally required from the next-of-kin at the time of hospital declaration.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">
              3
            </div>
            <p className="font-bold text-slate-800 text-sm">Download Donor Card</p>
            <p>
              Carry your official digital Donor Pledge Card with your NOTTO registration reference in your wallet.
            </p>
          </div>
        </div>

        <div className="pt-2 text-center">
          <Link
            to="/organ/donate"
            className="inline-flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-all"
          >
            <span>Proceed to Organ Pledge Registration</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
