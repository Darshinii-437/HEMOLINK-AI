import { useCallback, useEffect, useState } from "react";
import { Bell, Check, ExternalLink, RefreshCw } from "lucide-react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppLayout } from "../components/layout/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { listNotifications, markNotificationRead } from "../services/platformApi";
import type { NotificationRecord } from "../types/domain";
import { mapAuthError } from "../utils/authErrors";

export function NotificationsPage() {
  const { getToken } = useAuth();
  const { t } = useI18n();
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setItems(await listNotifications(getToken));
    } catch (err) {
      setError(mapAuthError(err).message);
    }
  }, [getToken]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [load]);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(getToken, id);
      await load();
    } catch (err) {
      setError(mapAuthError(err).message);
    }
  };

  return (
    <AppLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)" }}>{t("navNotifications")}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            Emergency alerts, donor responses, expiry alerts, and verification updates.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          <button type="button" className="btn-secondary btn-sm" onClick={() => void load()}>
            <RefreshCw size={14} aria-hidden="true" />
            {t("refresh")}
          </button>
          <Bell size={22} color="var(--color-mint)" aria-hidden="true" />
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <section className="surface-card card-padded">
        {items.length === 0 ? (
          <div className="empty-state">
            <p>You have no notifications yet.</p>
          </div>
        ) : (
          <div className="card-stack">
            {items.map((n) => {
              const mapMatch = n.body.match(/https:\/\/www\.google\.com\/maps\/dir\/[^\s)]+/);
              return (
                <article key={n.id} className="info-card">
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                    <strong>{n.title}</strong>
                    <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                      <StatusBadge
                        tone={n.severity === "critical" ? "red" : n.severity === "warning" ? "amber" : "teal"}
                        label={n.category.replace(/_/g, " ")}
                      />
                      {!n.readAt && (
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => void handleMarkRead(n.id)}
                        >
                          <Check size={13} aria-hidden="true" />
                          Mark Read
                        </button>
                      )}
                    </div>
                  </div>
                  <p style={{ fontSize: "0.87rem", color: "var(--color-text-secondary)", wordBreak: "break-word" }}>
                    {n.body}
                  </p>
                  {mapMatch && (
                    <div>
                      <a href={mapMatch[0]} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
                        <ExternalLink size={13} aria-hidden="true" />
                        Navigate to Hospital
                      </a>
                    </div>
                  )}
                  <span style={{ fontSize: "0.73rem", color: "var(--color-text-muted)" }}>
                    {new Date(n.createdAt).toLocaleString()} {n.readAt ? "· Read" : "· Unread"}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AppLayout>
  );
}
