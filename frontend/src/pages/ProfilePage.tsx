import { useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { ROLE_LABELS, type LanguageCode } from "../types/auth";
import { mapAuthError } from "../utils/authErrors";

export function ProfilePage() {
  const { profile, updateProfile } = useAuth();
  const { setLanguage, t } = useI18n();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    profile?.preferredLanguage ?? "en"
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "info" | "error"; text: string } | null>(null);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim(),
        phone: phone.trim(),
        preferredLanguage,
      });
      setLanguage(preferredLanguage);
      setFeedback({ type: "info", text: "Profile updated successfully." });
    } catch (err) {
      setFeedback({ type: "error", text: mapAuthError(err).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("profileTitle")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            {t("profileSub")}
          </p>
        </div>
        <UserRound size={22} color="var(--color-mint)" aria-hidden="true" />
      </div>

      <section className="surface-card card-padded" style={{ maxWidth: 680 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <strong style={{ fontSize: "1.05rem" }}>{profile?.displayName}</strong>
            <p style={{ fontSize: "0.84rem", color: "var(--color-text-muted)" }}>{profile?.email}</p>
          </div>
          {profile?.verifiedRole && (
            <StatusBadge tone="mint" label={ROLE_LABELS[profile.verifiedRole]} />
          )}
        </div>

        {feedback && (
          <ErrorBanner variant={feedback.type} message={feedback.text} onDismiss={() => setFeedback(null)} />
        )}

        <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="profile-name" className="field-label">Full Name</label>
              <input
                id="profile-name"
                className="field-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="profile-phone" className="field-label">Phone Number</label>
              <input
                id="profile-phone"
                className="field-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="field-group">
              <label htmlFor="profile-lang" className="field-label">Language Preference</label>
              <select
                id="profile-lang"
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

          <div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "..." : t("saveChanges")}
            </button>
          </div>
        </form>
      </section>
    </AppLayout>
  );
}
