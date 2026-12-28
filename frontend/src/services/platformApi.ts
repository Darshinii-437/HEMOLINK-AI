import type { LanguageCode, UserProfile } from "../types/auth";
import type {
  AssistantResponse,
  AuditEvent,
  BloodComponentRule,
  BloodGroup,
  BloodRequest,
  BloodUnitView,
  DonorProfile,
  DonorResponseRecord,
  ExpiryReport,
  FacilitySummary,
  LocationPermission,
  NotificationRecord,
  RequestStatus,
  RequestUrgency,
  UnitStatus,
  UpsertDonorPayload,
} from "../types/domain";
import { apiRequest, type TokenProvider } from "./apiClient";

// Donor Management
export const getMyDonorProfile = (getToken: TokenProvider) =>
  apiRequest<DonorProfile | null>("/api/v1/donors/me", { getToken });

export const saveMyDonorProfile = (getToken: TokenProvider, payload: UpsertDonorPayload) =>
  apiRequest<DonorProfile>("/api/v1/donors/me", { method: "PUT", body: payload, getToken });

export const getMyDonorHistory = (getToken: TokenProvider) =>
  apiRequest<DonorResponseRecord[]>("/api/v1/donors/me/history", { getToken });

// Emergency Requests & Consent-Based Location Sharing
export const listBloodRequests = (getToken: TokenProvider) =>
  apiRequest<BloodRequest[]>("/api/v1/requests", { getToken });

export const createBloodRequest = (
  getToken: TokenProvider,
  payload: {
    bloodGroup: BloodGroup;
    componentCode: string;
    unitsNeeded: number;
    urgency: RequestUrgency;
    hospitalName: string;
    city: string;
    locationDetails?: string;
    notes?: string;
  }
) => apiRequest<BloodRequest>("/api/v1/requests", { method: "POST", body: payload, getToken });

export const updateBloodRequestStatus = (
  getToken: TokenProvider,
  requestId: string,
  payload: { status: RequestStatus; confirmationNote?: string }
) =>
  apiRequest<BloodRequest>(`/api/v1/requests/${requestId}/status`, {
    method: "PATCH",
    body: payload,
    getToken,
  });

export const respondToBloodRequest = (
  getToken: TokenProvider,
  requestId: string,
  payload: {
    decision: "accepted" | "declined";
    grantLocationSharing: boolean;
    approxArea?: string;
    latitude?: number;
    longitude?: number;
    message?: string;
  }
) =>
  apiRequest<DonorResponseRecord>(`/api/v1/requests/${requestId}/respond`, {
    method: "POST",
    body: payload,
    getToken,
  });

export const listRequestLocations = (getToken: TokenProvider, requestId: string) =>
  apiRequest<LocationPermission[]>(`/api/v1/requests/${requestId}/locations`, { getToken });

export const revokeLocationPermission = (getToken: TokenProvider, permId: string) =>
  apiRequest<LocationPermission>(`/api/v1/locations/${permId}`, {
    method: "DELETE",
    getToken,
  });

// Inventory, FEFO & Expiry Monitoring
export const getComponentRules = (getToken: TokenProvider) =>
  apiRequest<BloodComponentRule[]>("/api/v1/inventory/components", { getToken });

export const listBloodUnitsFefo = (
  getToken: TokenProvider,
  filters?: { bloodGroup?: string; componentCode?: string }
) => {
  const params = new URLSearchParams();
  if (filters?.bloodGroup) params.set("bloodGroup", filters.bloodGroup);
  if (filters?.componentCode) params.set("componentCode", filters.componentCode);
  const qs = params.toString();
  return apiRequest<BloodUnitView[]>(`/api/v1/inventory/units${qs ? `?${qs}` : ""}`, {
    getToken,
  });
};

export const createBloodUnit = (
  getToken: TokenProvider,
  payload: {
    unitCode: string;
    bloodGroup: BloodGroup;
    componentCode: string;
    collectionDate: string;
    expiryDate?: string;
    notes?: string;
  }
) => apiRequest<BloodUnitView>("/api/v1/inventory/units", { method: "POST", body: payload, getToken });

export const updateBloodUnitStatus = (
  getToken: TokenProvider,
  unitId: string,
  payload: { status: UnitStatus; reason?: string }
) =>
  apiRequest<BloodUnitView>(`/api/v1/inventory/units/${unitId}/status`, {
    method: "PATCH",
    body: payload,
    getToken,
  });

export const getExpiryReport = (getToken: TokenProvider) =>
  apiRequest<ExpiryReport>("/api/v1/inventory/expiry-report", { getToken });

export const runExpirySweep = (getToken: TokenProvider) =>
  apiRequest<{ markedExpired: number; alertsSent: number }>("/api/v1/inventory/expiry-sweep", {
    method: "POST",
    getToken,
  });

// Facilities Discovery
export const listVerifiedFacilities = (getToken: TokenProvider, city?: string) => {
  const qs = city?.trim() ? `?city=${encodeURIComponent(city.trim())}` : "";
  return apiRequest<FacilitySummary[]>(`/api/v1/facilities${qs}`, { getToken });
};

// Notifications
export const listNotifications = (getToken: TokenProvider) =>
  apiRequest<NotificationRecord[]>("/api/v1/notifications", { getToken });

export const markNotificationRead = (getToken: TokenProvider, id: string) =>
  apiRequest<NotificationRecord>(`/api/v1/notifications/${id}/read`, {
    method: "PATCH",
    getToken,
  });

// Unified Agentic AI Assistant
export const sendAssistantMessage = (
  getToken: TokenProvider,
  payload: { message: string; language: LanguageCode; currentModule?: string }
) =>
  apiRequest<AssistantResponse>("/api/v1/assistant/message", {
    method: "POST",
    body: payload,
    getToken,
  });

export const confirmAssistantAction = (
  getToken: TokenProvider,
  payload: { actionToken: string; confirm: boolean }
) =>
  apiRequest<AssistantResponse>("/api/v1/assistant/confirm", {
    method: "POST",
    body: payload,
    getToken,
  });

// Dev-only workspace switcher (disabled in production or when org verification is enforced)
export const switchDevRole = (
  getToken: TokenProvider,
  role: "donor" | "patient" | "hospital" | "blood_bank"
) =>
  apiRequest<import("../types/auth").SessionResponse>("/api/v1/dev/switch-role", {
    method: "POST",
    body: { role },
    getToken,
  });

// Admin Verification & Audits
export const listPendingVerifications = (getToken: TokenProvider) =>
  apiRequest<UserProfile[]>("/api/v1/admin/pending-verifications", { getToken });

export const decideOrgVerification = (
  getToken: TokenProvider,
  userId: string,
  payload: { approve: boolean; note?: string }
) =>
  apiRequest<UserProfile>(`/api/v1/admin/verifications/${userId}`, {
    method: "POST",
    body: payload,
    getToken,
  });

export const listAuditLogs = (getToken: TokenProvider) =>
  apiRequest<AuditEvent[]>("/api/v1/admin/audit-logs", { getToken });
