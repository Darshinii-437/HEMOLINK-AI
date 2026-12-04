import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Search,
  AlertTriangle,
  Building2,
  Users,
  Clock,
  HeartHandshake,
  CheckCircle2,
  Calendar,
  Compass,
  ArrowRight,
  ShieldCheck,
  Zap,
  Activity,
  Award,
  LocateFixed
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { donorService } from '../../services/donorService';

export default function HomePage() {
  const { t, language } = useApp();
  const navigate = useNavigate();

  // Search Bar State
  const [searchBloodGroup, setSearchBloodGroup] = useState('');
  const [searchComponent, setSearchComponent] = useState('RBC');
  const [searchCity, setSearchCity] = useState('');

  // Live Metrics State
  const [metrics, setMetrics] = useState({
    facilitiesCount: 6,
    totalUnits: 145,
    donorVolunteers: 185,
    activeAlertsCount: 3,
  });
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [loadingMetrics, setLoadingMetrics] = useState(true);

  // Quick Eligibility Quiz State
  const [quizAge, setQuizAge] = useState(true);
  const [quizWeight, setQuizWeight] = useState(true);
  const [quizCooldown, setQuizCooldown] = useState(true);
  const [quizHealth, setQuizHealth] = useState(true);

  useEffect(() => {
    // Fetch live inventory and network metrics
    Promise.all([
      api.getInventorySummary().catch(() => null),
      api.getHospitalNetwork().catch(() => null),
      donorService.getAlerts().catch(() => []),
    ]).then(([invSummary, netData, alerts]) => {
      setMetrics({
        facilitiesCount: netData?.network_count || 6,
        totalUnits: invSummary?.total_available_units || 145,
        donorVolunteers: 185,
        activeAlertsCount: alerts?.length || 3,
      });
      if (Array.isArray(alerts)) {
        setActiveAlerts(alerts.slice(0, 3));
      }
      setLoadingMetrics(false);
    });
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchBloodGroup) params.set('blood_group', searchBloodGroup);
    if (searchComponent) params.set('component', searchComponent);
    if (searchCity) params.set('city', searchCity);
    navigate(`/find-blood?${params.toString()}`);
  };

  const isEligible = quizAge && quizWeight && quizCooldown && quizHealth;

  const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
  const components = ['RBC', 'Platelets', 'Plasma', 'Whole Blood'];

  return (
    <div className="space-y-16 pb-16">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white pt-16 pb-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        {/* Subtle background glow effect */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-6xl mx-auto relative z-10 space-y-8 text-center">
          
          {/* Badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            <span>HEMO LINK: AI Emergency Blood & Organ Platform</span>
          </div>

          {/* Headlines */}
          <div className="space-y-3 max-w-4xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
              {t('hero_title_1')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-rose-400 to-amber-400">
                {t('hero_title_2')}
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              {t('hero_desc')}
            </p>
          </div>

          {/* Quick Search Card */}
          <div className="max-w-4xl mx-auto bg-slate-800/90 border border-slate-700/80 rounded-2xl p-4 sm:p-6 shadow-2xl backdrop-blur-lg">
            <form onSubmit={handleQuickSearch} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-left">
              
              {/* Blood Group */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                  {t('filter_blood_group')}
                </label>
                <select
                  value={searchBloodGroup}
                  onChange={(e) => setSearchBloodGroup(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-red-500 focus:outline-none"
                >
                  <option value="">{t('filter_all_groups')}</option>
                  {bloodGroups.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              {/* Component */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                  {t('filter_component')}
                </label>
                <select
                  value={searchComponent}
                  onChange={(e) => setSearchComponent(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-red-500 focus:outline-none"
                >
                  {components.map((comp) => (
                    <option key={comp} value={comp}>
                      {comp}
                    </option>
                  ))}
                </select>
              </div>

              {/* City */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                  {t('filter_city')}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Metro City"
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs placeholder-slate-500 focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>

              {/* Action Button */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold py-2.5 px-4 rounded-lg flex items-center justify-center space-x-2 transition-all shadow-md shadow-red-900/30"
                >
                  <Search className="w-4 h-4" />
                  <span>{t('btn_search')}</span>
                </button>
              </div>

            </form>
          </div>

          {/* Quick CTA Links */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/emergency-request"
              className="flex items-center space-x-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold px-5 py-3 rounded-xl shadow-lg shadow-red-900/30 transition-all hover:scale-102"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{t('btn_emergency_requisition')}</span>
            </Link>

            <Link
              to="/blood-map?locate=1"
              className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-5 py-3 rounded-xl shadow-lg shadow-emerald-950/30 transition-all hover:scale-102"
            >
              <LocateFixed className="w-4 h-4" />
              <span>Find Nearby Hospitals</span>
            </Link>

            <Link
              to="/organ/donate"
              className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 border border-slate-700 text-xs font-bold px-5 py-3 rounded-xl transition-all"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>{t('btn_pledge_organ')}</span>
            </Link>

            <Link
              to="/camps"
              className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-3 rounded-xl border border-slate-700 transition-all"
            >
              <Calendar className="w-4 h-4 text-blue-400" />
              <span>{t('btn_find_camps')}</span>
            </Link>
          </div>

          {/* Live Platform Statistics Ticker */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 max-w-4xl mx-auto border-t border-slate-800/80">
            <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-red-400 font-mono">
                {metrics.facilitiesCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{t('hero_stat_facilities')}</p>
            </div>
            <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-emerald-400 font-mono">
                {metrics.totalUnits}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{t('hero_stat_units')}</p>
            </div>
            <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-blue-400 font-mono">
                {metrics.donorVolunteers}+
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{t('hero_stat_volunteers')}</p>
            </div>
            <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-amber-400 font-mono">
                18 min
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{t('hero_stat_response')}</p>
            </div>
          </div>

        </div>
      </section>

      {/* Live Emergency Broadcasts Feed (If active) */}
      {activeAlerts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-red-950 via-slate-900 to-slate-900 border border-red-800/60 rounded-2xl p-5 shadow-lg">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <span className="p-2.5 bg-red-600/20 text-red-500 rounded-xl border border-red-500/30">
                  <Activity className="w-5 h-5 animate-pulse" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                    <span>Live Emergency Donor Broadcasts</span>
                    <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded-full font-mono">
                      {activeAlerts.length} Active
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Immediate blood callouts for open surgical cases across regional trauma centers.
                  </p>
                </div>
              </div>

              <Link
                to="/emergency-alerts"
                className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center space-x-1 shrink-0"
              >
                <span>View All Alerts</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800">
              {activeAlerts.map((alt) => (
                <div
                  key={alt.id}
                  className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 flex flex-col justify-between space-y-2 hover:border-red-500/50 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white font-mono font-bold text-xs">
                        {alt.blood_group} ({alt.component})
                      </span>
                      <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
                        {alt.urgency}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-200 mt-2 line-clamp-1">
                      {alt.facility_name}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {alt.message}
                    </p>
                  </div>

                  <Link
                    to="/emergency-alerts"
                    className="inline-block text-center text-xs font-bold py-1.5 px-3 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white transition-colors"
                  >
                    Respond as Donor
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4 Pillars of HEMO LINK Platform */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto mb-10">
          <span className="text-xs font-mono font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2.5 py-1 rounded-full border border-red-200">
            Integrated Architecture
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            How HEMO LINK Saves Lives
          </h2>
          <p className="text-xs text-slate-500">
            A unified network coordinating emergency requisitions, inventory verification, volunteer donors, and organ corridors.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Pillar 1 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Emergency Requisition</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Hospital emergency departments submit urgent blood requisitions with automated multi-factor source discovery and status timelines.
              </p>
            </div>
            <Link
              to="/emergency-request"
              className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center space-x-1"
            >
              <span>Submit Request</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Pillar 2 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Stock Visibility</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Citizens and physicians view accredited hospital and blood bank reserves with verification indicators and non-expired stock counts.
              </p>
            </div>
            <Link
              to="/find-blood"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>Search Availability</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Pillar 3 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Donor Emergency Network</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Voluntary citizens join the active emergency caller registry, receive geolocated alerts, and book appointment slots at nearby centers.
              </p>
            </div>
            <Link
              to="/donor"
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
            >
              <span>Join Donor Network</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Pillar 4 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Organ Green Corridor</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Authorized transplant coordinators track organ retrievals, monitor cold ischemia timers, and coordinate traffic-police green corridors.
              </p>
            </div>
            <Link
              to="/organ/transport"
              className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center space-x-1"
            >
              <span>Track Transport</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>
      </section>

      {/* Interactive 60-Second Eligibility Quiz Widget */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 border border-slate-800 shadow-xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          
          <div className="space-y-4">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-400 bg-red-950/60 px-2.5 py-1 rounded-full border border-red-800/80">
              Interactive Donor Screener
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
              Are you eligible to donate blood today?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Check your eligibility in 30 seconds before scheduling a donation appointment or heading to a local mobile donation camp.
            </p>

            {/* Result callout */}
            <div className={`p-4 rounded-xl border ${
              isEligible
                ? 'bg-emerald-950/60 border-emerald-700/80 text-emerald-200'
                : 'bg-amber-950/60 border-amber-700/80 text-amber-200'
            }`}>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className={`w-5 h-5 ${isEligible ? 'text-emerald-400' : 'text-amber-400'}`} />
                <span className="font-bold text-sm">
                  {isEligible ? 'You are eligible to donate!' : 'Rest or preparation required.'}
                </span>
              </div>
              <p className="text-xs mt-1 text-slate-300">
                {isEligible
                  ? 'Your responses match standard National Blood Transfusion Council donor guidelines.'
                  : 'Please review minimum age (18+), weight (45kg+), and 90-day interval criteria.'}
              </p>
            </div>

            {isEligible && (
              <div className="pt-2">
                <Link
                  to="/appointments"
                  className="inline-flex items-center space-x-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Book Donation Appointment</span>
                </Link>
              </div>
            )}
          </div>

          {/* Quiz Switches */}
          <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-5 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Eligibility Checklist
            </h4>

            <div className="space-y-3 text-xs">
              
              <label className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-700 cursor-pointer">
                <span>Age is between 18 and 65 years</span>
                <input
                  type="checkbox"
                  checked={quizAge}
                  onChange={(e) => setQuizAge(e.target.checked)}
                  className="w-4 h-4 accent-red-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-700 cursor-pointer">
                <span>Body weight is at least 45 kg (100 lbs)</span>
                <input
                  type="checkbox"
                  checked={quizWeight}
                  onChange={(e) => setQuizWeight(e.target.checked)}
                  className="w-4 h-4 accent-red-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-700 cursor-pointer">
                <span>Last blood donation was over 90 days ago</span>
                <input
                  type="checkbox"
                  checked={quizCooldown}
                  onChange={(e) => setQuizCooldown(e.target.checked)}
                  className="w-4 h-4 accent-red-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-700 cursor-pointer">
                <span>Feeling well, no fever or active antibiotics</span>
                <input
                  type="checkbox"
                  checked={quizHealth}
                  onChange={(e) => setQuizHealth(e.target.checked)}
                  className="w-4 h-4 accent-red-600 rounded"
                />
              </label>

            </div>
          </div>

        </div>
      </section>

      {/* Awareness Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              One Donation. Three Lives Saved.
            </h3>
            <p className="text-xs sm:text-sm text-red-100 leading-relaxed">
              Separating whole blood into Red Blood Cells, Platelets, and Plasma enables a single donation to treat three distinct patients undergoing surgery, chemotherapy, and burn trauma.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/camps"
              className="bg-white text-red-700 hover:bg-red-50 text-xs font-bold px-5 py-3 rounded-xl shadow-md transition-all text-center"
            >
              Find a Donation Camp
            </Link>
            <Link
              to="/awareness"
              className="bg-red-800/60 hover:bg-red-800 text-white border border-red-400/40 text-xs font-bold px-5 py-3 rounded-xl transition-all text-center"
            >
              Learn Compatibility
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
