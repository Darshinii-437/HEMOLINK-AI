import type { LanguageCode, UserRole } from "./auth";

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

export const BLOOD_GROUPS: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export type AvailabilityStatus = "available" | "temporarily_unavailable" | "do_not_disturb";

export interface DonorProfile {
  userId: string;
  bloodGroup: BloodGroup;
  city: string;
  area?: string | null;
  availabilityStatus: AvailabilityStatus;
  unavailableUntil?: string | null;
  consentContact: boolean;
  consentEmergencyAlerts: boolean;
  consentLocationSharing: boolean;
  consentUpdatedAt: string;
  lastDonatedDate?: string | null;
  donationCount: number;
  updatedAt: string;
}

export interface UpsertDonorPayload {
  bloodGroup: BloodGroup;
  city: string;
  area?: string;
  availabilityStatus: AvailabilityStatus;
  consentContact: boolean;
  consentEmergencyAlerts: boolean;
  consentLocationSharing: boolean;
  lastDonatedDate?: string;
}

export interface BloodComponentRule {
  code: string;
  displayName: string;
  standardShelfLifeDays: number;
  storageCondition: string;
  expiryWarningDays: number;
  expiryCriticalHours: number;
  referenceNote: string;
}

export type UnitStatus = "available" | "reserved" | "issued" | "expired" | "discarded";
export type ExpiryRisk = "ok" | "warning" | "critical" | "expired";
export type DataFreshness = "live" | "recently_updated" | "stale";

export interface BloodUnitView {
  id: string;
  bloodBankUserId: string;
  bloodBankName: string;
  city: string;
  unitCode: string;
  bloodGroup: BloodGroup;
  componentCode: string;
  collectionDate: string;
  expiryDate: string;
  status: UnitStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  daysUntilExpiry: number;
  expiryRisk: ExpiryRisk;
  freshness: DataFreshness;
}

export interface ExpiryReport {
  generatedAt: string;
  expiredCount: number;
  criticalCount: number;
  warningCount: number;
  availableOkCount: number;
  atRiskUnits: BloodUnitView[];
}

export type RequestUrgency = "critical" | "urgent" | "planned";
export type RequestStatus =
  | "created"
  | "searching"
  | "notification_sent"
  | "response_received"
  | "confirmed"
  | "fulfilled"
  | "cancelled"
  | "expired";

export interface BloodRequest {
  id: string;
  requesterUserId: string;
  bloodGroup: BloodGroup;
  componentCode: string;
  unitsNeeded: number;
  urgency: RequestUrgency;
  hospitalName: string;
  city: string;
  locationDetails?: string | null;
  notes?: string | null;
  status: RequestStatus;
  matchingBankCount: number;
  matchingDonorCount: number;
  dataFreshnessNote: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface FacilitySummary {
  userId: string;
  role: UserRole;
  organizationName: string;
  licenseNumber: string;
  city: string;
  address?: string | null;
  contactPhone?: string | null;
  availableUnitsTotal: number;
  lastUpdatedAt?: string | null;
  freshness: DataFreshness;
}

export interface NotificationRecord {
  id: string;
  recipientUserId: string;
  category: string;
  severity: string;
  title: string;
  body: string;
  language: LanguageCode;
  readAt?: string | null;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actorUserId?: string | null;
  firebaseUid: string;
  action: string;
  outcome: string;
  detail: string;
  occurredAt: string;
}

export type AgentCapability = "understand" | "guide" | "act";

export interface PendingAgentAction {
  token: string;
  toolName: string;
  summary: string;
  payloadJson: Record<string, unknown>;
  createdAt: string;
  expiresAt: string;
}

export interface AssistantResponse {
  sessionId: string;
  capabilityUsed: AgentCapability;
  reply: string;
  language: LanguageCode;
  activeWorkflow?: string | null;
  workflowStep: number;
  sources: string[];
  pendingAction?: PendingAgentAction | null;
  safetyDisclaimer?: string | null;
  data?: Record<string, unknown> | null;
}

export interface DonorResponseRecord {
  id: string;
  requestId: string;
  donorUserId: string;
  decision: "accepted" | "declined";
  locationSharingGranted: boolean;
  message?: string | null;
  respondedAt: string;
}

export interface LocationPermission {
  id: string;
  requestId: string;
  donorUserId: string;
  recipientUserId: string;
  active: boolean;
  latitude?: number | null;
  longitude?: number | null;
  approxArea?: string | null;
  grantedAt: string;
  expiresAt: string;
}
