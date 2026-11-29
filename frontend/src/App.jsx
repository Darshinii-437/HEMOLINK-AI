import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';

// Layouts & Global Components
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import Toast from './components/common/Toast';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Emergency Coordination Pages (Lazy Loaded)
const EmergencyRequestPage = lazy(() => import('./pages/emergency/EmergencyRequestPage'));
const TrackEmergencyPage = lazy(() => import('./pages/emergency/TrackEmergencyPage'));
const CompatibilityPage = lazy(() => import('./pages/emergency/CompatibilityPage'));

// Hospital Operations Pages (Lazy Loaded)
const HospitalDashboardPage = lazy(() => import('./pages/hospital/HospitalDashboardPage'));
const HospitalInventoryPage = lazy(() => import('./pages/hospital/HospitalInventoryPage'));
const HospitalRequestsPage = lazy(() => import('./pages/hospital/HospitalRequestsPage'));
const HospitalNetworkPage = lazy(() => import('./pages/hospital/HospitalNetworkPage'));

// Blood Bank Center Pages (Lazy Loaded)
const BloodBankDashboardPage = lazy(() => import('./pages/bloodbank/BloodBankDashboardPage'));
const BloodBankInventoryPage = lazy(() => import('./pages/bloodbank/BloodBankInventoryPage'));
const BloodBankRequestsPage = lazy(() => import('./pages/bloodbank/BloodBankRequestsPage'));

// AI & Prediction Engine Pages (Lazy Loaded)
const AIDashboardPage = lazy(() => import('./pages/ai/AIDashboardPage'));
const DemandPredictionPage = lazy(() => import('./pages/ai/DemandPredictionPage'));
const ShortagePredictionPage = lazy(() => import('./pages/ai/ShortagePredictionPage'));
const ExpiryRiskPage = lazy(() => import('./pages/ai/ExpiryRiskPage'));
const SourceRecommendationPage = lazy(() => import('./pages/ai/SourceRecommendationPage'));

// Public Portal Pages (Lazy Loaded)
const HomePage = lazy(() => import('./pages/public/HomePage'));
const FindBloodPage = lazy(() => import('./pages/public/FindBloodPage'));
const BloodMapPage = lazy(() => import('./pages/public/BloodMapPage'));
const CampsPage = lazy(() => import('./pages/public/CampsPage'));
const AwarenessPage = lazy(() => import('./pages/public/AwarenessPage'));

// Authentication Pages (Lazy Loaded)
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const VerifyOtpPage = lazy(() => import('./pages/auth/VerifyOtpPage'));

// Donor Network Pages (Lazy Loaded)
const DonorDashboardPage = lazy(() => import('./pages/donor/DonorDashboardPage'));
const DonorProfilePage = lazy(() => import('./pages/donor/DonorProfilePage'));
const DonorHistoryPage = lazy(() => import('./pages/donor/DonorHistoryPage'));
const DonorAppointmentsPage = lazy(() => import('./pages/donor/DonorAppointmentsPage'));
const DonorEmergencyAlertsPage = lazy(() => import('./pages/donor/DonorEmergencyAlertsPage'));
const DonorEmergencyNetworkPage = lazy(() => import('./pages/donor/DonorEmergencyNetworkPage'));

// Unified Organ Coordination Hub (Lazy Loaded)
const OrganCoordinationPage = lazy(() => import('./pages/organ/OrganCoordinationPage'));

// Verification & Administration Pages (Lazy Loaded)
const VerificationStatusPage = lazy(() => import('./pages/verification/VerificationStatusPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 space-y-3">
      <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">
        Loading HEMO LINK Module...
      </p>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="text-center py-20 space-y-4">
      <h1 className="text-5xl font-black text-slate-800">404</h1>
      <p className="text-sm text-slate-500">The requested HEMO LINK platform page could not be located.</p>
      <div className="flex justify-center space-x-3 pt-2">
        <Link
          to="/"
          className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition-colors"
        >
          Return to Public Home
        </Link>
        <Link
          to="/hospital"
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-colors"
        >
          Hospital Portal
        </Link>
      </div>
    </div>
  );
}

function PublicPageFrame({ children }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {children}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toast />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* =================================================================== */}
          {/* PUBLIC ROUTES - Wrapped in PublicLayout with hotlines & EN/TA       */}
          {/* =================================================================== */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/find-blood" element={<FindBloodPage />} />
            <Route path="/blood-map" element={<BloodMapPage />} />
            <Route path="/camps" element={<CampsPage />} />
            <Route path="/awareness" element={<AwarenessPage />} />

            {/* Organ Coordination & Donation Routes (Consistent Public UI) */}
            <Route path="/organ" element={<OrganCoordinationPage isPublicLayout />} />
            <Route path="/organ/coordination" element={<OrganCoordinationPage isPublicLayout />} />
            <Route path="/organ/transport" element={<OrganCoordinationPage isPublicLayout />} />
            <Route path="/organ/donate" element={<OrganCoordinationPage isPublicLayout />} />
            <Route path="/organ/information" element={<OrganCoordinationPage isPublicLayout />} />

            {/* Public Credential Verification, Emergency Requisition, Compatibility & Citizen Donor Actions */}
            <Route path="/verification" element={<PublicPageFrame><VerificationStatusPage /></PublicPageFrame>} />
            <Route path="/emergency-request" element={<PublicPageFrame><EmergencyRequestPage isPublicLayout /></PublicPageFrame>} />
            <Route path="/track-emergency" element={<Navigate to="/track-emergency/LL-1001" replace />} />
            <Route path="/track-emergency/:requestId" element={<PublicPageFrame><TrackEmergencyPage isPublicLayout /></PublicPageFrame>} />
            <Route path="/compatibility" element={<PublicPageFrame><CompatibilityPage /></PublicPageFrame>} />
            <Route path="/emergency-alerts" element={<PublicPageFrame><DonorEmergencyAlertsPage /></PublicPageFrame>} />
            <Route path="/appointments" element={<PublicPageFrame><DonorAppointmentsPage /></PublicPageFrame>} />

            {/* Authentication Pages */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-otp" element={<VerifyOtpPage />} />

            {/* Backward compatible auth paths */}
            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/auth/register" element={<RegisterPage />} />
            <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/auth/verify-otp" element={<VerifyOtpPage />} />
          </Route>

          {/* =================================================================== */}
          {/* DASHBOARD ROUTES - Authenticated Role-Protected Workspace           */}
          {/* =================================================================== */}
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            {/* Emergency Blood Routes */}
            <Route path="/emergency/request" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><EmergencyRequestPage /></ProtectedRoute>} />
            <Route path="/emergency/track" element={<Navigate to="/emergency/track/LL-1001" replace />} />
            <Route path="/emergency/track/:requestId" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><TrackEmergencyPage /></ProtectedRoute>} />
            <Route path="/emergency/compatibility" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><CompatibilityPage /></ProtectedRoute>} />

            {/* Hospital Operations Routes */}
            <Route path="/hospital" element={<ProtectedRoute allowedRoles={['hospital', 'admin']}><HospitalDashboardPage /></ProtectedRoute>} />
            <Route path="/hospital/inventory" element={<ProtectedRoute allowedRoles={['hospital', 'admin']}><HospitalInventoryPage /></ProtectedRoute>} />
            <Route path="/hospital/requests" element={<ProtectedRoute allowedRoles={['hospital', 'admin']}><HospitalRequestsPage /></ProtectedRoute>} />
            <Route path="/hospital/network" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><HospitalNetworkPage /></ProtectedRoute>} />
            <Route path="/hospital/expiry" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><ExpiryRiskPage /></ProtectedRoute>} />

            {/* Blood Bank Operations Routes */}
            <Route path="/bloodbank" element={<ProtectedRoute allowedRoles={['blood_bank', 'hospital', 'admin']}><BloodBankDashboardPage /></ProtectedRoute>} />
            <Route path="/bloodbank/inventory" element={<ProtectedRoute allowedRoles={['blood_bank', 'hospital', 'admin']}><BloodBankInventoryPage /></ProtectedRoute>} />
            <Route path="/bloodbank/requests" element={<ProtectedRoute allowedRoles={['blood_bank', 'hospital', 'admin']}><BloodBankRequestsPage /></ProtectedRoute>} />

            {/* AI & Predictive Intelligence Routes */}
            <Route path="/ai" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><AIDashboardPage /></ProtectedRoute>} />
            <Route path="/ai/demand" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><DemandPredictionPage /></ProtectedRoute>} />
            <Route path="/ai/shortage" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><ShortagePredictionPage /></ProtectedRoute>} />
            <Route path="/ai/expiry" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><ExpiryRiskPage /></ProtectedRoute>} />
            <Route path="/ai/source-recommendation" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><SourceRecommendationPage /></ProtectedRoute>} />
            <Route path="/ai/camp-recommendation" element={<ProtectedRoute allowedRoles={['hospital', 'blood_bank', 'admin']}><CampsPage /></ProtectedRoute>} />

            {/* Voluntary Donor Portal Routes */}
            <Route path="/donor" element={<ProtectedRoute allowedRoles={['donor', 'admin']}><DonorDashboardPage /></ProtectedRoute>} />
            <Route path="/donor/profile" element={<ProtectedRoute allowedRoles={['donor', 'admin']}><DonorProfilePage /></ProtectedRoute>} />
            <Route path="/donor/history" element={<ProtectedRoute allowedRoles={['donor', 'admin']}><DonorHistoryPage /></ProtectedRoute>} />
            <Route path="/donor/appointments" element={<ProtectedRoute allowedRoles={['donor', 'admin']}><DonorAppointmentsPage /></ProtectedRoute>} />
            <Route path="/donor/emergency-alerts" element={<ProtectedRoute allowedRoles={['donor', 'admin']}><DonorEmergencyAlertsPage /></ProtectedRoute>} />
            <Route path="/donor/emergency-network" element={<ProtectedRoute allowedRoles={['donor', 'admin']}><DonorEmergencyNetworkPage /></ProtectedRoute>} />

            {/* Hospital Organ Coordination Route (Keeps Dashboard Sidebar Context) */}
            <Route path="/hospital/organ" element={<ProtectedRoute allowedRoles={['hospital', 'admin']}><OrganCoordinationPage /></ProtectedRoute>} />

            {/* Universal Verification and Platform Governance */}
            <Route path="/verification/status" element={<VerificationStatusPage />} />
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="/admin/verification" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />

            {/* 404 Route */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
