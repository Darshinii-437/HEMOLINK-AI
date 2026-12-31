import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, QrCode, X } from "lucide-react";
import type { BloodRequest } from "../../types/domain";
import { StatusBadge } from "./StatusBadge";

interface EmergencyQrCardModalProps {
  request: BloodRequest | null;
  onClose: () => void;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

/**
 * Generates a real, offline-capable QR Code & downloadable PNG Emergency Poster Card.
 * Privacy-safe: contains ONLY hospital/blood request details, NEVER private donor info.
 */
export function EmergencyQrCardModal({ request, onClose }: EmergencyQrCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl = request
    ? `${window.location.origin}/requests?ref=${encodeURIComponent(request.id.slice(0, 8))}`
    : "";

  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request, onClose]);

  useEffect(() => {
    if (!request) {
      setPosterUrl(null);
      return;
    }

    let cancelled = false;
    const renderPoster = async () => {
      const qrCanvas = document.createElement("canvas");
      await QRCode.toCanvas(qrCanvas, shareUrl, {
        width: 340,
        margin: 2,
        color: { dark: "#050C0A", light: "#FFFFFF" },
        errorCorrectionLevel: "M",
      });

      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const W = 900;
      const H = 1140;
      canvas.width = W;
      canvas.height = H;

      // Dark emerald poster background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#051914");
      bg.addColorStop(0.55, "#081412");
      bg.addColorStop(1, "#050C0A");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle border frame
      ctx.strokeStyle = "rgba(66, 214, 176, 0.45)";
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, W - 56, H - 56);

      // Top urgent crimson bar
      ctx.fillStyle = request.urgency === "critical" ? "#B83245" : "#E9AD49";
      ctx.fillRect(28, 28, W - 56, 86);
      ctx.fillStyle = request.urgency === "critical" ? "#FFFFFF" : "#101B19";
      ctx.font = "bold 34px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        `URGENT BLOOD REQUEST · ${request.urgency.toUpperCase()}`,
        W / 2,
        83
      );

      // Brand line
      ctx.fillStyle = "#42D6B0";
      ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
      ctx.fillText("HEMO LINK AI", W / 2, 170);

      // Big blood group badge
      ctx.fillStyle = "rgba(184, 50, 69, 0.18)";
      ctx.beginPath();
      ctx.roundRect(180, 205, W - 360, 150, 24);
      ctx.fill();
      ctx.strokeStyle = "rgba(184, 50, 69, 0.75)";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 78px system-ui, -apple-system, sans-serif";
      ctx.fillText(request.bloodGroup, W / 2, 290);
      ctx.fillStyle = "#FFCBD3";
      ctx.font = "600 26px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        `${request.unitsNeeded} unit(s) · ${request.componentCode.toUpperCase()}`,
        W / 2,
        334
      );

      // Hospital details
      ctx.fillStyle = "#F4F8F6";
      ctx.font = "bold 32px system-ui, -apple-system, sans-serif";
      let nextY = wrapText(
        ctx,
        `${request.hospitalName}, ${request.city}`,
        W / 2,
        420,
        W - 140,
        42
      );
      if (request.locationDetails) {
        ctx.fillStyle = "#B6CDC6";
        ctx.font = "500 24px system-ui, -apple-system, sans-serif";
        nextY = wrapText(ctx, `Ward / Area: ${request.locationDetails}`, W / 2, nextY + 8, W - 140, 34);
      }

      // White card behind QR for crisp phone scanning
      const qrSize = 330;
      const qrY = Math.max(495, nextY + 26);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(W / 2 - (qrSize + 40) / 2, qrY - 20, qrSize + 40, qrSize + 40, 22);
      ctx.fill();
      ctx.drawImage(qrCanvas, W / 2 - qrSize / 2, qrY, qrSize, qrSize);

      // Scan prompt
      const footerY = qrY + qrSize + 68;
      ctx.fillStyle = "#42D6B0";
      ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
      ctx.fillText("Scan QR to respond voluntarily", W / 2, footerY);

      ctx.fillStyle = "#B6CDC6";
      ctx.font = "500 21px system-ui, -apple-system, sans-serif";
      ctx.fillText("Emergency Helplines (India):  108  ·  104  ·  112", W / 2, footerY + 46);

      ctx.fillStyle = "#7D9B93";
      ctx.font = "500 18px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        "No private donor data shared · Confirm eligibility onsite at the blood bank",
        W / 2,
        H - 58
      );

      if (!cancelled) {
        setPosterUrl(canvas.toDataURL("image/png"));
      }
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [request, shareUrl]);

  if (!request) return null;

  const handleDownload = () => {
    if (!posterUrl) return;
    const link = document.createElement("a");
    link.href = posterUrl;
    link.download = `hemolink-request-${request.bloodGroup.replace("+", "pos").replace("-", "neg")}-${request.id.slice(0, 6)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <>
      <div className="ai-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Emergency QR Poster Card"
        className="surface-card card-padded"
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 60,
          width: "min(92vw, 460px)",
          maxHeight: "92vh",
          overflowY: "auto",
          background: "rgba(6, 16, 14, 0.98)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <QrCode size={18} color="var(--color-mint)" aria-hidden="true" />
            <h2 style={{ fontSize: "1.06rem" }}>Emergency QR Poster</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close QR poster">
            <X size={16} />
          </button>
        </div>

        <StatusBadge
          tone={request.urgency === "critical" ? "red" : "amber"}
          label={`${request.unitsNeeded}× ${request.bloodGroup} · ${request.hospitalName}`}
        />

        <div style={{ display: "flex", justifyContent: "center" }}>
          <canvas
            ref={canvasRef}
            style={{
              width: "100%",
              maxWidth: 320,
              height: "auto",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--color-border)",
            }}
          />
        </div>

        <p style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", textAlign: "center" }}>
          Safe to post on WhatsApp status, college groups, or notice boards — contains zero private donor details.
        </p>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={handleDownload}
            disabled={!posterUrl}
          >
            <Download size={14} aria-hidden="true" />
            Download PNG Poster
          </button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => void handleCopy()}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? "Link Copied" : "Copy Request Link"}
          </button>
        </div>
      </div>
    </>
  );
}
