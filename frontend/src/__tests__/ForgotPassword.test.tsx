import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";
import { I18nProvider } from "../i18n/I18nContext";
import { LoginPage } from "../pages/LoginPage";

describe("LoginPage Forgot Password flow", () => {
  it("switches to password reset with email pre-filled and displays safe confirmation", async () => {
    const user = userEvent.setup();
    const resetPassword = vi.fn().mockResolvedValue(true);

    const ctx: AuthContextValue = {
      firebaseUser: null,
      profile: null,
      nextStep: null,
      status: "unauthenticated",
      error: null,
      firebaseEnv: { configured: true, missingKeys: [], emulatorEnabled: false },
      signInWithGoogle: vi.fn().mockResolvedValue(true),
      signInWithEmail: vi.fn().mockResolvedValue(true),
      registerWithEmail: vi.fn().mockResolvedValue(true),
      resetPassword,
      completeOnboarding: vi.fn().mockResolvedValue("dashboard"),
      refreshSession: vi.fn().mockResolvedValue(undefined),
      updateProfile: vi.fn(),
      signOut: vi.fn().mockResolvedValue(undefined),
      clearError: vi.fn(),
      getToken: vi.fn().mockResolvedValue(null),
    };

    render(
      <I18nProvider>
        <AuthContext.Provider value={ctx}>
          <MemoryRouter initialEntries={["/login"]}>
            <LoginPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </I18nProvider>
    );

    await user.type(screen.getByLabelText(/email address/i), "donor@example.org");
    await user.click(screen.getByRole("button", { name: /forgot password\?/i }));

    expect(screen.getByRole("heading", { name: /reset your password/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveValue("donor@example.org");

    await user.click(screen.getByRole("button", { name: /send reset link/i }));
    expect(resetPassword).toHaveBeenCalledWith("donor@example.org");
    expect(
      await screen.findByText(/if an account exists for that email/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /back to sign in/i }));
    expect(screen.getByRole("tab", { name: /sign in/i })).toBeInTheDocument();
  });
});
