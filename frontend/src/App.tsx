import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { GravityAmbientBackground } from "./components/common/GravityAmbientBackground";
import { LoadingScreen } from "./components/common/LoadingScreen";
import { AccessibilityProvider } from "./context/AccessibilityContext";
import { AuthProvider } from "./context/AuthContext";
import { I18nProvider } from "./i18n/I18nContext";
import { LoginPage } from "./pages/LoginPage";

// Route-level code splitting keeps the initial /login bundle small and fast.
const AccountRestrictedPage = lazy(() =>
  import("./pages/AccountRestrictedPage").then((m) => ({ default: m.AccountRestrictedPage }))
);
const AdminVerificationPage = lazy(() =>
  import("./pages/AdminVerificationPage").then((m) => ({ default: m.AdminVerificationPage }))
);
const DashboardShellPage = lazy(() =>
  import("./pages/DashboardShellPage").then((m) => ({ default: m.DashboardShellPage }))
);
const DonorPortalPage = lazy(() =>
  import("./pages/DonorPortalPage").then((m) => ({ default: m.DonorPortalPage }))
);
const EducationPage = lazy(() =>
  import("./pages/EducationPage").then((m) => ({ default: m.EducationPage }))
);
const EligibilityCheckerPage = lazy(() =>
  import("./pages/EligibilityCheckerPage").then((m) => ({ default: m.EligibilityCheckerPage }))
);
const EmergencyRequestsPage = lazy(() =>
  import("./pages/EmergencyRequestsPage").then((m) => ({ default: m.EmergencyRequestsPage }))
);
const ExpiryMonitorPage = lazy(() =>
  import("./pages/ExpiryMonitorPage").then((m) => ({ default: m.ExpiryMonitorPage }))
);
const FacilitiesPage = lazy(() =>
  import("./pages/FacilitiesPage").then((m) => ({ default: m.FacilitiesPage }))
);
const InventoryPage = lazy(() =>
  import("./pages/InventoryPage").then((m) => ({ default: m.InventoryPage }))
);
const NotificationsPage = lazy(() =>
  import("./pages/NotificationsPage").then((m) => ({ default: m.NotificationsPage }))
);
const OnboardingPage = lazy(() =>
  import("./pages/OnboardingPage").then((m) => ({ default: m.OnboardingPage }))
);
const OrganDonationPage = lazy(() =>
  import("./pages/OrganDonationPage").then((m) => ({ default: m.OrganDonationPage }))
);
const ProfilePage = lazy(() =>
  import("./pages/ProfilePage").then((m) => ({ default: m.ProfilePage }))
);
const UnauthorizedPage = lazy(() =>
  import("./pages/UnauthorizedPage").then((m) => ({ default: m.UnauthorizedPage }))
);
const VerificationPendingPage = lazy(() =>
  import("./pages/VerificationPendingPage").then((m) => ({ default: m.VerificationPendingPage }))
);

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen message="Loading page..." />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/onboarding"
          element={
            <ProtectedRoute allowOnboarding>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/verification-pending"
          element={
            <ProtectedRoute allowPendingVerification>
              <VerificationPendingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/account-restricted"
          element={
            <ProtectedRoute allowRestricted>
              <AccountRestrictedPage />
            </ProtectedRoute>
          }
        />

        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Role Dashboards */}
        <Route
          path="/dashboard/donor"
          element={
            <ProtectedRoute allowedRoles={["donor"]}>
              <DashboardShellPage role="donor" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/patient"
          element={
            <ProtectedRoute allowedRoles={["patient"]}>
              <DashboardShellPage role="patient" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/hospital"
          element={
            <ProtectedRoute allowedRoles={["hospital"]}>
              <DashboardShellPage role="hospital" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/blood_bank"
          element={
            <ProtectedRoute allowedRoles={["blood_bank"]}>
              <DashboardShellPage role="blood_bank" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DashboardShellPage role="admin" />
            </ProtectedRoute>
          }
        />

        {/* Integrated Modules (Phases 2–8) */}
        <Route
          path="/donor"
          element={
            <ProtectedRoute allowedRoles={["donor"]}>
              <DonorPortalPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/eligibility"
          element={
            <ProtectedRoute allowedRoles={["donor", "patient", "admin"]}>
              <EligibilityCheckerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <EmergencyRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute allowedRoles={["blood_bank", "hospital", "admin"]}>
              <InventoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/expiry"
          element={
            <ProtectedRoute allowedRoles={["blood_bank", "hospital", "admin"]}>
              <ExpiryMonitorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/facilities"
          element={
            <ProtectedRoute>
              <FacilitiesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/education"
          element={
            <ProtectedRoute allowedRoles={["donor", "patient", "admin"]}>
              <EducationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/organ-donation"
          element={
            <ProtectedRoute allowedRoles={["donor", "patient", "admin"]}>
              <OrganDonationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminVerificationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <AccessibilityProvider>
      <I18nProvider>
        <GravityAmbientBackground />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </I18nProvider>
    </AccessibilityProvider>
  );
}

export default App;
