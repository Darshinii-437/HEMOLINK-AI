import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Droplets,
  HeartHandshake,
  LogOut,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { HemoLinkLogo } from "../components/brand/HemoLinkLogo";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { LanguageCode, SelfAssignableRole } from "../types/auth";
import { mapAuthError } from "../utils/authErrors";

const ROLE_OPTIONS: Array<{
  value: SelfAssignableRole;
  title: string;
  description: string;
  requiresVerification: boolean;
  icon: typeof HeartHandshake;
}> = [
  {
    value: "donor",
    title: "Voluntary Donor",
    description:
      "Manage availability status, consent settings, and donation requests.",
    requiresVerification: false,
    icon: HeartHandshake,
  },
  {
    value: "patient",
    title: "Patient / Family Requester",
    description:
      "Create blood requests, locate verified banks, and track responses.",
    requiresVerification: false,
    icon: UserRound,
  },
  {
    value: "hospital",
    title: "Hospital",
    description:
      "Coordinate emergency blood requests and monitor verified facility access.",
    requiresVerification: true,
    icon: Building2,
  },
  {
    value: "blood_bank",
    title: "Blood Bank",
    description:
      "Manage unit inventory, component lifecycles, and FEFO expiry alerts.",
    requiresVerification: true,
    icon: Droplets,
  },
];

export function OnboardingPage() {
  const { profile, completeOnboarding, signOut } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    profile?.preferredLanguage ?? "en"
  );
  const [role, setRole] = useState<SelfAssignableRole>("donor");
  const [organizationName, setOrganizationName] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isOrgRole = role === "hospital" || role === "blood_bank";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (displayName.trim().length < 2) {
      setFormError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (isOrgRole) {
      if (
        organizationName.trim().length < 2 ||
        licenseNumber.trim().length < 3 ||
        city.trim().length < 2
      ) {
        setFormError(
          "Organization name, registration/license number, and city are required for hospital and blood bank onboarding."
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const nextStep = await completeOnboarding({
        displayName: displayName.trim(),
        phone: phone.trim() || undefined,
        preferredLanguage,
        role,
        organizationName: isOrgRole ? organizationName.trim() : undefined,
        licenseNumber: isOrgRole ? licenseNumber.trim() : undefined,
        city: isOrgRole ? city.trim() : undefined,
        address: isOrgRole && address.trim() ? address.trim() : undefined,
      });

      if (nextStep === "verification_pending") {
        navigate("/verification-pending", { replace: true });
      } else {
        navigate(`/dashboard/${role}`, { replace: true });
      }
    } catch (err) {
      setFormError(mapAuthError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <header className="top-nav">
        <HemoLinkLogo size={32} subtitle="Account Onboarding" />
        <button type="button" className="btn-secondary" onClick={() => void signOut()}>
          <LogOut size={15} aria-hidden="true" />
          Sign Out
        </button>
      </header>

      <main className="centered-main">
        <form className="surface-card onboarding-card" onSubmit={handleSubmit} noValidate>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
            <div>
              <StatusBadge tone="mint" label="Step 2 of 2 · Profile Setup" showDot={false} />
              <h1 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginTop: "0.7rem" }}>
                Complete your HEMO LINK AI profile
              </h1>
              <p style={{ color: "var(--color-text-secondary)", marginTop: "0.35rem", fontSize: "0.93rem" }}>
                Signed in as <span className="mono" style={{ color: "var(--color-white)" }}>{profile?.email}</span>
              </p>
            </div>
          </div>

          {formError && (
            <ErrorBanner
              variant="error"
              message={formError}
              onDismiss={() => setFormError(null)}
            />
          )}

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="displayName" className="field-label">
                Full Name *
              </label>
              <input
                id="displayName"
                className="field-input"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your name"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="phone" className="field-label">
                Phone Number (Optional)
              </label>
              <input
                id="phone"
                className="field-input"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="field-group">
              <label htmlFor="language" className="field-label">
                Preferred Language
              </label>
              <select
                id="language"
                className="field-select"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
              >
                <option value="en">English</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
          </div>

          <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
            <legend className="field-label" style={{ marginBottom: "0.65rem" }}>
              Select Account Role *
            </legend>
            <div className="role-grid">
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = role === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    className={`role-card ${selected ? "role-card--selected" : ""}`}
                    onClick={() => setRole(opt.value)}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: "0.5rem" }}>
                      <span className="pillar-icon" aria-hidden="true">
                        <Icon size={17} />
                      </span>
                      {opt.requiresVerification ? (
                        <StatusBadge tone="amber" label="Verification Required" showDot={false} />
                      ) : (
                        <StatusBadge tone="teal" label="Immediate Access" showDot={false} />
                      )}
                    </div>
                    <strong style={{ fontSize: "0.96rem", marginTop: "0.2rem" }}>
                      {opt.title}
                    </strong>
                    <span style={{ fontSize: "0.81rem", color: "var(--color-text-secondary)" }}>
                      {opt.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {isOrgRole && (
            <div
              style={{
                padding: "1.15rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid rgba(233, 173, 73, 0.35)",
                background: "rgba(233, 173, 73, 0.06)",
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              <div style={{ display: "flex", gap: "0.65rem", alignItems: "flex-start" }}>
                <ShieldAlert size={18} color="var(--color-amber)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <p style={{ fontSize: "0.85rem", color: "#fde9c5" }}>
                  Selecting <strong>{role === "hospital" ? "Hospital" : "Blood Bank"}</strong> submits a verification request. Facility privileges remain locked until an authorized administrator approves your license details.
                </p>
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label htmlFor="organizationName" className="field-label">
                    Organization Name *
                  </label>
                  <input
                    id="organizationName"
                    className="field-input"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g., Apollo City Blood Centre"
                    required
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="licenseNumber" className="field-label">
                    Registration / License Number *
                  </label>
                  <input
                    id="licenseNumber"
                    className="field-input"
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="Official facility license ID"
                    required
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="city" className="field-label">
                    City *
                  </label>
                  <input
                    id="city"
                    className="field-input"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Chennai"
                    required
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="address" className="field-label">
                    Street Address (Optional)
                  </label>
                  <input
                    id="address"
                    className="field-input"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Building / locality"
                  />
                </div>
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? "Submitting profile..."
                : isOrgRole
                  ? "Submit for Organization Verification"
                  : "Complete Onboarding"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
