import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { User } from "firebase/auth";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";
import { OnboardingPage } from "../pages/OnboardingPage";
import type { UserProfile } from "../types/auth";

const baseProfile: UserProfile = {
  id: "u1",
  firebaseUid: "uid-new-1",
  email: "ops@cityhospital.example",
  emailVerified: true,
  displayName: "City Hospital Ops",
  preferredLanguage: "en",
  requestedRole: null,
  verifiedRole: null,
  accountStatus: "onboarding_required",
  verificationStatus: "not_required",
  onboardingCompleted: false,
  createdAt: "2026-12-28T00:00:00Z",
  updatedAt: "2026-12-28T00:00:00Z",
  lastLoginAt: "2026-12-28T00:00:00Z",
};

describe("OnboardingPage", () => {
  it("never exposes an Admin self-registration option", () => {
    const ctx: AuthContextValue = {
      firebaseUser: { uid: "uid-new-1" } as User,
      profile: baseProfile,
      nextStep: "onboarding",
      status: "authenticated",
      error: null,
      firebaseEnv: { configured: true, missingKeys: [], emulatorEnabled: false },
      signInWithGoogle: vi.fn(),
      completeOnboarding: vi.fn(),
      refreshSession: vi.fn(),
      updateProfile: vi.fn(),
      signOut: vi.fn(),
      clearError: vi.fn(),
      getToken: vi.fn().mockResolvedValue("test-token"),
    };

    render(
      <AuthContext.Provider value={ctx}>
        <MemoryRouter>
          <OnboardingPage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.queryByRole("button", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("shows verification fields for Hospital role and routes to verification-pending", async () => {
    const user = userEvent.setup();
    const completeOnboarding = vi.fn().mockResolvedValue("verification_pending");

    const ctx: AuthContextValue = {
      firebaseUser: { uid: "uid-new-1" } as User,
      profile: baseProfile,
      nextStep: "onboarding",
      status: "authenticated",
      error: null,
      firebaseEnv: { configured: true, missingKeys: [], emulatorEnabled: false },
      signInWithGoogle: vi.fn(),
      completeOnboarding,
      refreshSession: vi.fn(),
      updateProfile: vi.fn(),
      signOut: vi.fn(),
      clearError: vi.fn(),
      getToken: vi.fn().mockResolvedValue("test-token"),
    };

    render(
      <AuthContext.Provider value={ctx}>
        <MemoryRouter initialEntries={["/onboarding"]}>
          <Routes>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route
              path="/verification-pending"
              element={<div>Pending Verification Page</div>}
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await user.click(screen.getByRole("button", { name: /hospital/i }));
    expect(screen.getByLabelText(/organization name/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/organization name/i), "City Care Hospital");
    await user.type(
      screen.getByLabelText(/registration \/ license number/i),
      "TN-HOSP-2026-88"
    );
    await user.type(screen.getByLabelText(/city/i), "Chennai");

    await user.click(
      screen.getByRole("button", { name: /submit for organization verification/i })
    );

    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({
        role: "hospital",
        organizationName: "City Care Hospital",
        licenseNumber: "TN-HOSP-2026-88",
        city: "Chennai",
      })
    );
    expect(await screen.findByText("Pending Verification Page")).toBeInTheDocument();
  });
});
