import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { User } from "firebase/auth";
import { UnifiedAssistantDrawer } from "../components/assistant/UnifiedAssistantDrawer";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";
import { I18nProvider, useI18n } from "../i18n/I18nContext";
import { OrganDonationPage } from "../pages/OrganDonationPage";
import type { UserProfile } from "../types/auth";

const donorProfile: UserProfile = {
  id: "u1",
  firebaseUid: "fb-1",
  email: "donor@example.org",
  emailVerified: true,
  displayName: "Test Donor",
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

function makeAuthCtx(): AuthContextValue {
  return {
    firebaseUser: { uid: "fb-1" } as User,
    profile: donorProfile,
    nextStep: "dashboard",
    status: "authenticated",
    error: null,
    firebaseEnv: { configured: true, missingKeys: [], emulatorEnabled: false },
    signInWithGoogle: vi.fn().mockResolvedValue(true),
    completeOnboarding: vi.fn().mockResolvedValue("dashboard"),
    refreshSession: vi.fn().mockResolvedValue(undefined),
    updateProfile: vi.fn().mockResolvedValue(donorProfile),
    signOut: vi.fn().mockResolvedValue(undefined),
    clearError: vi.fn(),
    getToken: vi.fn().mockResolvedValue("valid-jwt"),
  };
}

function LanguageProbe() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="nav-label">{t("navInventory")}</span>
      <button type="button" onClick={() => setLanguage("ta")}>Switch Tamil</button>
      <button type="button" onClick={() => setLanguage("hi")}>Switch Hindi</button>
    </div>
  );
}

describe("Multilingual system, Organ awareness, and Unified AI", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("switches seamlessly between English, Tamil, and Hindi without losing state", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <LanguageProbe />
      </I18nProvider>
    );

    expect(screen.getByTestId("lang")).toHaveTextContent("en");
    await user.click(screen.getByRole("button", { name: "Switch Tamil" }));
    expect(screen.getByTestId("lang")).toHaveTextContent("ta");
    expect(screen.getByTestId("nav-label")).toHaveTextContent("FEFO");

    await user.click(screen.getByRole("button", { name: "Switch Hindi" }));
    expect(screen.getByTestId("lang")).toHaveTextContent("hi");
    expect(screen.getByTestId("nav-label")).toHaveTextContent("रक्त भंडार");
  });

  it("shows strictly educational awareness on OrganDonationPage with no matching/allocation controls", () => {
    render(
      <I18nProvider>
        <AuthContext.Provider value={makeAuthCtx()}>
          <MemoryRouter>
            <OrganDonationPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </I18nProvider>
    );

    expect(screen.getAllByText(/NOTTO/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/does not track organ availability/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /match organ/i })).not.toBeInTheDocument();
  });

  it("renders confirmation gate before executing sensitive AI ACT tools and supports voice fallback", async () => {
    const user = userEvent.setup();
    let assistantStep = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("/health")) {
        return new Response(JSON.stringify({ status: "ok", aiProvider: "gemini" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      assistantStep += 1;
      if (assistantStep === 1) {
        return new Response(
          JSON.stringify({
            sessionId: "sess-1",
            capabilityUsed: "act",
            reply: "Before dispatching alerts, please confirm.",
            language: "en",
            workflowStep: 0,
            sources: ["Verified Backend API Store"],
            pendingAction: {
              token: "tok-123",
              toolName: "notify_consented_donors",
              summary: "Send emergency alert to 0 consented O+ donors?",
              payloadJson: { bloodGroup: "O+" },
              createdAt: "2026-12-28T00:00:00Z",
              expiresAt: "2026-12-28T00:10:00Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          sessionId: "sess-1",
          capabilityUsed: "act",
          reply: "Verified backend result: dispatched 0 notification(s).",
          language: "en",
          workflowStep: 0,
          sources: ["Verified Backend API Store"],
          pendingAction: null,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    render(
      <I18nProvider>
        <AuthContext.Provider value={makeAuthCtx()}>
          <UnifiedAssistantDrawer open onClose={vi.fn()} currentModule="/requests" />
        </AuthContext.Provider>
      </I18nProvider>
    );

    // Voice fallback in jsdom (SpeechRecognition unsupported)
    await user.click(screen.getByRole("button", { name: /voice input/i }));
    expect(screen.getByText(/not supported in this browser/i)).toBeInTheDocument();

    // Send action prompt -> confirmation gate appears
    await user.type(screen.getByPlaceholderText(/ask or speak/i), "Notify available O+ donors");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(/Confirmation Required/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Confirm & Execute/i }));
    expect(await screen.findByText(/Verified backend result/i)).toBeInTheDocument();
  });

  it("stops voice playback immediately when Stop Voice is clicked", async () => {
    const user = userEvent.setup();
    const cancelSpy = vi.fn();
    const speakSpy = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel: cancelSpy,
        speak: speakSpy,
      },
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class MockUtterance {
        text: string;
        lang = "";
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(text: string) {
          this.text = text;
        }
      }
    );

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("/health")) {
        return new Response(JSON.stringify({ status: "ok", aiProvider: "gemini" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({
          sessionId: "sess-2",
          capabilityUsed: "understand",
          reply: "Wait 6 to 12 months after a tattoo before donating whole blood.",
          language: "en",
          workflowStep: 0,
          sources: ["India NBTC Deferral Reference"],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    render(
      <I18nProvider>
        <AuthContext.Provider value={makeAuthCtx()}>
          <UnifiedAssistantDrawer open onClose={vi.fn()} currentModule="/education" />
        </AuthContext.Provider>
      </I18nProvider>
    );

    await user.type(screen.getByPlaceholderText(/ask or speak/i), "Can I donate after a tattoo?");
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText(/6 to 12 months/i)).toBeInTheDocument();
    expect(speakSpy).toHaveBeenCalled();

    const stopBtn = await screen.findByRole("button", { name: /stop voice playback/i });
    cancelSpy.mockClear();
    await user.click(stopBtn);
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
