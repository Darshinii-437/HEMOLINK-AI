import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { User } from "firebase/auth";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";
import { I18nProvider } from "../i18n/I18nContext";
import { EligibilityCheckerPage } from "../pages/EligibilityCheckerPage";
import type { UserProfile } from "../types/auth";

const donorProfile: UserProfile = {
  id: "u1",
  firebaseUid: "fb-1",
  email: "donor@example.org",
  emailVerified: true,
  displayName: "Donor Test",
  preferredLanguage: "en",
  requestedRole: "donor",
  verifiedRole: "donor",
  accountStatus: "active",
  verificationStatus: "not_required",
  onboardingCompleted: true,
  createdAt: "2026-12-28T00:00:00Z",
  updatedAt: "2026-12-28T00:00:00Z",
  lastLoginAt: "2026-12-28T00:00:00Z",
};

describe("EligibilityCheckerPage", () => {
  it("flags recent tattoo deferral and always displays medical disclaimer", async () => {
    const user = userEvent.setup();
    const ctx: AuthContextValue = {
      firebaseUser: { uid: "fb-1" } as User,
      profile: donorProfile,
      nextStep: "dashboard",
      status: "authenticated",
      error: null,
      firebaseEnv: { configured: true, missingKeys: [], emulatorEnabled: false },
      signInWithGoogle: vi.fn(),
      completeOnboarding: vi.fn(),
      refreshSession: vi.fn(),
      updateProfile: vi.fn(),
      signOut: vi.fn(),
      clearError: vi.fn(),
      getToken: vi.fn().mockResolvedValue("tok"),
    };

    render(
      <I18nProvider>
        <AuthContext.Provider value={ctx}>
          <MemoryRouter>
            <EligibilityCheckerPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </I18nProvider>
    );

    expect(screen.getByText(/not medical clearance/i)).toBeInTheDocument();
    expect(screen.getByText(/Likely Meets General Reference Criteria/i)).toBeInTheDocument();

    await user.click(screen.getByLabelText(/tattoo or body piercing/i));
    expect(
      screen.getByText(/Suggested Temporary Wait or Medical Review/i)
    ).toBeInTheDocument();
  });
});
