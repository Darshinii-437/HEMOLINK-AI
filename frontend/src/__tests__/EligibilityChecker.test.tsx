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
  it("shows required checks with zero pre-filled defaults and flags entered deferrals", async () => {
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
    expect(screen.getByText(/Valid Government Photo ID/i)).toBeInTheDocument();
    expect(screen.getByText(/Haemoglobin Level/i)).toBeInTheDocument();

    // Nothing pre-filled / no verdict shown by default
    expect(screen.getByLabelText(/Age \(years\)/i)).toHaveValue(null);
    expect(screen.getByLabelText(/Weight \(kg\)/i)).toHaveValue(null);
    expect(screen.getByLabelText(/Sex \(for recovery interval/i)).toHaveValue("");
    expect(screen.getByText(/Awaiting Your Input/i)).toBeInTheDocument();
    expect(screen.queryByText(/Likely Meets General Reference Criteria/i)).not.toBeInTheDocument();

    // User ticks recent tattoo -> review notice appears
    await user.click(screen.getByLabelText(/tattoo or body piercing/i));
    expect(screen.getByText(/Review Recommended Based on What You Entered/i)).toBeInTheDocument();
  });
});
