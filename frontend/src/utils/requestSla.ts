import type { BloodRequest } from "../types/domain";

export type SlaLevel = "none" | "normal" | "warning" | "escalate";

export interface RequestSlaInfo {
  elapsedMinutes: number;
  elapsedLabel: string;
  level: SlaLevel;
}

export function formatElapsed(minutes: number): string {
  const safe = Math.max(0, Math.floor(minutes));
  if (safe < 1) return "<1m";
  if (safe < 60) return `${safe}m`;
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function evaluateRequestSla(req: BloodRequest, nowMs: number): RequestSlaInfo {
  const isWaitingForResponse =
    req.status === "created" ||
    req.status === "searching" ||
    req.status === "notification_sent";

  const createdMs = new Date(req.createdAt).getTime();
  if (!Number.isFinite(createdMs)) {
    return { elapsedMinutes: 0, elapsedLabel: "—", level: "none" };
  }

  const elapsedMinutes = Math.max(0, Math.floor((nowMs - createdMs) / 60000));
  const elapsedLabel = formatElapsed(elapsedMinutes);

  if (!isWaitingForResponse) {
    return { elapsedMinutes, elapsedLabel, level: "none" };
  }

  if (req.urgency === "critical") {
    if (elapsedMinutes >= 30) return { elapsedMinutes, elapsedLabel, level: "escalate" };
    if (elapsedMinutes >= 15) return { elapsedMinutes, elapsedLabel, level: "warning" };
    return { elapsedMinutes, elapsedLabel, level: "normal" };
  }

  if (req.urgency === "urgent") {
    if (elapsedMinutes >= 60) return { elapsedMinutes, elapsedLabel, level: "escalate" };
    if (elapsedMinutes >= 30) return { elapsedMinutes, elapsedLabel, level: "warning" };
    return { elapsedMinutes, elapsedLabel, level: "normal" };
  }

  return { elapsedMinutes, elapsedLabel, level: "normal" };
}
