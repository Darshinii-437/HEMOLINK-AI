interface HemoLinkLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

/**
 * Original HEMO LINK AI geometric vector identity:
 * An emerald-bordered hex shield housing an intertwined blood droplet,
 * teal coordination ring, and crimson pulse core.
 */
export function HemoLinkLogo({
  size = 36,
  showWordmark = true,
  subtitle,
}: HemoLinkLogoProps) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.7rem",
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hl-shield" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0D8B78" />
            <stop offset="100%" stopColor="#073B32" />
          </linearGradient>
          <linearGradient id="hl-ring" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#42D6B0" />
            <stop offset="100%" stopColor="#0D8B78" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="13"
          fill="url(#hl-shield)"
          stroke="#42D6B0"
          strokeOpacity="0.48"
          strokeWidth="1.5"
        />
        <path
          d="M24 10.5C24 10.5 14 21.6 14 28.4C14 34 18.5 38 24 38C29.5 38 34 34 34 28.4C34 21.6 24 10.5 24 10.5Z"
          fill="#050C0A"
          fillOpacity="0.55"
          stroke="url(#hl-ring)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M17.2 28.2H20.8L22.6 24.4L25.4 31.8L27.4 28.2H30.8"
          stroke="#42D6B0"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="19.5" r="2.6" fill="#B83245" stroke="#F4F8F6" strokeOpacity="0.7" strokeWidth="0.9" />
      </svg>

      {showWordmark && (
        <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.05 }}>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "1.08rem",
              letterSpacing: "-0.02em",
              color: "var(--color-white)",
            }}
          >
            HEMO LINK <span style={{ color: "var(--color-mint-cta)" }}>AI</span>
          </span>
          {subtitle && (
            <span
              style={{
                fontSize: "0.7rem",
                color: "var(--color-text-muted)",
                marginTop: "0.18rem",
              }}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
