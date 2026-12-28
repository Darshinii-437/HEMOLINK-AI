import { AlertTriangle, Info, X } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  variant?: "error" | "warning" | "info";
  onDismiss?: () => void;
}

export function ErrorBanner({
  message,
  variant = "error",
  onDismiss,
}: ErrorBannerProps) {
  const Icon = variant === "info" ? Info : AlertTriangle;
  return (
    <div
      className={`banner banner--${variant}`}
      role={variant === "error" ? "alert" : "status"}
    >
      <Icon size={18} style={{ flexShrink: 0, marginTop: "0.1rem" }} aria-hidden="true" />
      <div style={{ flex: 1 }}>{message}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "inherit",
            padding: 2,
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
