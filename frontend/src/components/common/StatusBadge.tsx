export type BadgeTone = "mint" | "teal" | "amber" | "red" | "neutral";

interface StatusBadgeProps {
  tone: BadgeTone;
  label: string;
  showDot?: boolean;
}

export function StatusBadge({ tone, label, showDot = true }: StatusBadgeProps) {
  return (
    <span className={`status-badge status-badge--${tone}`}>
      {showDot && <span className="status-dot" aria-hidden="true" />}
      {label}
    </span>
  );
}
