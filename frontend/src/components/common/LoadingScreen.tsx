import { HemoLinkLogo } from "../brand/HemoLinkLogo";

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = "Verifying secure session..." }: LoadingScreenProps) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <HemoLinkLogo size={42} showWordmark={false} />
      <div className="spinner" aria-hidden="true" />
      <p style={{ fontSize: "0.92rem" }}>{message}</p>
    </div>
  );
}
