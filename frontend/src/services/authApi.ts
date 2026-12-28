import type {
  OnboardingPayload,
  SessionResponse,
  UpdateProfilePayload,
  UserProfile,
} from "../types/auth";
import { apiRequest, type TokenProvider } from "./apiClient";

export function syncBackendSession(getToken: TokenProvider): Promise<SessionResponse> {
  return apiRequest<SessionResponse>("/api/v1/auth/session", {
    method: "POST",
    getToken,
  });
}

export function submitOnboarding(
  getToken: TokenProvider,
  payload: OnboardingPayload
): Promise<SessionResponse> {
  return apiRequest<SessionResponse>("/api/v1/auth/onboarding", {
    method: "POST",
    body: payload,
    getToken,
  });
}

export function fetchMyProfile(getToken: TokenProvider): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/users/me", {
    method: "GET",
    getToken,
  });
}

export function updateMyProfile(
  getToken: TokenProvider,
  payload: UpdateProfilePayload
): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/users/me", {
    method: "PATCH",
    body: payload,
    getToken,
  });
}

export function notifyBackendLogout(getToken: TokenProvider): Promise<{ status: string }> {
  return apiRequest<{ status: string }>("/api/v1/auth/logout", {
    method: "POST",
    getToken,
    retryOnUnauthorized: false,
  });
}
