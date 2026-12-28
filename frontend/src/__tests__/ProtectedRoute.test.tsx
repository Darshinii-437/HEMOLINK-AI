import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { User } from "firebase/auth";
import { ProtectedRoute } from "../components/auth/ProtectedRoute";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";
import type { UserProfile } from "../types/auth";

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: "user-1",
    firebaseUid: "fb-uid-123",
    email: "user@example.org",
    emailVerified: true,
    displayName: "Test User",
    photoUrl: null,
    phone: null,
    preferredLanguage: "en",
    requestedRole: "donor",
    verifiedRole: "donor",
    accountStatus: "active",
    verificationStatus: "not_required",
    organization: null,
    onboardingCompleted: true,
    createdAt: "2026-12-28T00:00:00Z",
    updatedAt: "2026-12-28T00:00:00Z",
    lastLoginAt: "2026-12-28T00:00:00Z",
    ...overrides,
  };
}

function renderWithAuth(
  authOverrides: Partial<AuthContextValue>,
  initialRoute: string,
  allowedRoles?: UserProfile["verifiedRole"][]
) {
  const ctx: AuthContextValue = {
    firebaseUser: { uid: "fb-uid-123" } as User,
    profile: makeProfile(),
    nextStep: "dashboard",
    status: "authenticated",
    error: null,
    firebaseEnv: { configured: true, missingKeys: [], emulatorEnabled: false },
    signInWithGoogle: vi.fn().mockResolvedValue(true),
    completeOnboarding: vi.fn().mockResolvedValue("dashboard"),
    refreshSession: vi.fn().mockResolvedValue(undefined),
    updateProfile: vi.fn().mockResolvedValue(makeProfile()),
    signOut: vi.fn().mockResolvedValue(undefined),
    clearError: vi.fn(),
    getToken: vi.fn().mockResolvedValue("test-token"),
    ...authOverrides,
  };

  return render(
    <AuthContext.Provider value={ctx}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/login" element={<div>Login View</div>} />
          <Route path="/onboarding" element={<div>Onboarding View</div>} />
          <Route
            path="/verification-pending"
            element={<div>Verification Pending View</div>}
          />
          <Route
            path="/account-restricted"
            element={<div>Account Restricted View</div>}
          />
          <Route path="/unauthorized" element={<div>Unauthorized View</div>} />
          <Route
            path="/dashboard/protected"
            element={
              <ProtectedRoute
                allowedRoles={
                  allowedRoles?.filter((r): r is NonNullable<typeof r> => Boolean(r))
                }
              >
                <div>Protected Content</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("ProtectedRoute", () => {
  it("redirects unauthenticated users to /login", () => {
    renderWithAuth(
      { status: "unauthenticated", firebaseUser: null, profile: null },
      "/dashboard/protected"
    );
    expect(screen.getByText("Login View")).toBeInTheDocument();
  });

  it("redirects users who have not finished onboarding to /onboarding", () => {
    renderWithAuth(
      {
        profile: makeProfile({
          accountStatus: "onboarding_required",
          onboardingCompleted: false,
          verifiedRole: null,
        }),
      },
      "/dashboard/protected"
    );
    expect(screen.getByText("Onboarding View")).toBeInTheDocument();
  });

  it("redirects unverified hospitals to /verification-pending", () => {
    renderWithAuth(
      {
        profile: makeProfile({
          requestedRole: "hospital",
          verifiedRole: null,
          accountStatus: "pending_verification",
          verificationStatus: "pending",
          onboardingCompleted: true,
        }),
      },
      "/dashboard/protected",
      ["hospital"]
    );
    expect(screen.getByText("Verification Pending View")).toBeInTheDocument();
  });

  it("redirects suspended users to /account-restricted", () => {
    renderWithAuth(
      {
        profile: makeProfile({
          accountStatus: "suspended",
        }),
      },
      "/dashboard/protected"
    );
    expect(screen.getByText("Account Restricted View")).toBeInTheDocument();
  });

  it("blocks active donors from hospital routes", () => {
    renderWithAuth(
      {
        profile: makeProfile({
          verifiedRole: "donor",
          accountStatus: "active",
        }),
      },
      "/dashboard/protected",
      ["hospital"]
    );
    expect(screen.getByText("Unauthorized View")).toBeInTheDocument();
  });

  it("allows verified active users with matching role", () => {
    renderWithAuth(
      {
        profile: makeProfile({
          verifiedRole: "blood_bank",
          accountStatus: "active",
          verificationStatus: "verified",
        }),
      },
      "/dashboard/protected",
      ["blood_bank"]
    );
    expect(screen.getByText("Protected Content")).toBeInTheDocument();
  });
});
