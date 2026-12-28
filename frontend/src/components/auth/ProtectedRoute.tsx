import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import type { UserRole } from "../../types/auth";
import { LoadingScreen } from "../common/LoadingScreen";

interface ProtectedRouteProps {
  children: ReactNode;
  allowOnboarding?: boolean;
  allowPendingVerification?: boolean;
  allowRestricted?: boolean;
  allowedRoles?: UserRole[];
}

/**
 * Route guard implementing Phase 1 UX access control.
 * Authoritative security enforcement always runs on the Rust backend.
 */
export function ProtectedRoute({
  children,
  allowOnboarding = false,
  allowPendingVerification = false,
  allowRestricted = false,
  allowedRoles,
}: ProtectedRouteProps) {
  const { status, profile, firebaseUser } = useAuth();
  const location = useLocation();

  if (status === "initializing" || status === "syncing_backend") {
    return <LoadingScreen />;
  }

  if (status === "unauthenticated" || !firebaseUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (status === "error" || !profile) {
    return <Navigate to="/login" replace />;
  }

  if (
    profile.accountStatus === "suspended" ||
    profile.accountStatus === "deactivated"
  ) {
    return allowRestricted ? <>{children}</> : <Navigate to="/account-restricted" replace />;
  }

  if (
    profile.accountStatus === "onboarding_required" ||
    !profile.onboardingCompleted
  ) {
    return allowOnboarding ? <>{children}</> : <Navigate to="/onboarding" replace />;
  }

  if (
    profile.accountStatus === "pending_verification" ||
    profile.accountStatus === "verification_rejected"
  ) {
    return allowPendingVerification ? (
      <>{children}</>
    ) : (
      <Navigate to="/verification-pending" replace />
    );
  }

  // Active account: enforce route role restrictions against backend-VERIFIED role only.
  if (allowedRoles && allowedRoles.length > 0) {
    if (!profile.verifiedRole || !allowedRoles.includes(profile.verifiedRole)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <>{children}</>;
}
