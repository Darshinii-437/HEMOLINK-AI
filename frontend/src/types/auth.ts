export type UserRole = "donor" | "patient" | "hospital" | "blood_bank" | "admin";

export type SelfAssignableRole = Exclude<UserRole, "admin">;

export type AccountStatus =
  | "onboarding_required"
  | "pending_verification"
  | "active"
  | "verification_rejected"
  | "suspended"
  | "deactivated";

export type VerificationStatus =
  | "not_required"
  | "pending"
  | "verified"
  | "rejected";

export type LanguageCode = "en" | "ta" | "hi";

export type NextStep =
  | "onboarding"
  | "verification_pending"
  | "dashboard"
  | "account_restricted";

export interface OrganizationDetails {
  organizationName: string;
  licenseNumber: string;
  city: string;
  address?: string | null;
}

export interface UserProfile {
  id: string;
  firebaseUid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  photoUrl?: string | null;
  phone?: string | null;
  preferredLanguage: LanguageCode;
  requestedRole?: UserRole | null;
  verifiedRole?: UserRole | null;
  accountStatus: AccountStatus;
  verificationStatus: VerificationStatus;
  organization?: OrganizationDetails | null;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface SessionResponse {
  user: UserProfile;
  nextStep: NextStep;
}

export interface OnboardingPayload {
  displayName: string;
  phone?: string;
  preferredLanguage: LanguageCode;
  role: SelfAssignableRole;
  organizationName?: string;
  licenseNumber?: string;
  city?: string;
  address?: string;
}

export interface UpdateProfilePayload {
  displayName?: string;
  phone?: string;
  preferredLanguage?: LanguageCode;
}

export interface ApiErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
  };
}

export const ROLE_LABELS: Record<UserRole, string> = {
  donor: "Voluntary Donor",
  patient: "Patient / Family Requester",
  hospital: "Hospital",
  blood_bank: "Blood Bank",
  admin: "Platform Administrator",
};
