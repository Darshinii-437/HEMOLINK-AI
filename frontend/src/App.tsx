import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { GravityAmbientBackground } from "./components/common/GravityAmbientBackground";
import { AuthProvider } from "./context/AuthContext";
import { I18nProvider } from "./i18n/I18nContext";
import { AccountRestrictedPage } from "./pages/AccountRestrictedPage";
import { AdminVerificationPage } from "./pages/AdminVerificationPage";
import { DashboardShellPage } from "./pages/DashboardShellPage";
import { DonorPortalPage } from "./pages/DonorPortalPage";
import { EducationPage } from "./pages/EducationPage";
import { EligibilityCheckerPage } from "./pages/EligibilityCheckerPage";
import { EmergencyRequestsPage } from "./pages/EmergencyRequestsPage";
import { ExpiryMonitorPage } from "./pages/ExpiryMonitorPage";
import { FacilitiesPage } from "./pages/FacilitiesPage";
import { InventoryPage } from "./pages/InventoryPage";
import { LoginPage } from "./pages/LoginPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { OrganDonationPage } from "./pages/OrganDonationPage";
import { ProfilePage } from "./pages/ProfilePage";
import { UnauthorizedPage } from "./pages/UnauthorizedPage";
import { VerificationPendingPage } from "./pages/VerificationPendingPage";

export function AppRoutes() {
  return (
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
  );
}

export function App() {
  return (
    <I18nProvider>
      <GravityAmbientBackground />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </I18nProvider>
  );
}

export default App;
