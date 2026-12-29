export interface FriendlyAuthError {
  code: string;
  message: string;
  isSilentDismiss?: boolean;
}

const FIREBASE_ERROR_MAP: Record<string, string> = {
  "auth/unauthorized-domain":
    "This domain is not authorized for Google Sign-In. Add the hostname (e.g., localhost, without http:// or port) in Firebase Console → Authentication → Settings → Authorized domains.",
  "auth/popup-blocked":
    "Your browser blocked the Google Sign-In popup. Allow popups for this site and try again.",
  "auth/popup-closed-by-user":
    "Google Sign-In was cancelled before completing.",
  "auth/cancelled-popup-request":
    "A previous sign-in window was still open. Please click Sign in with Google again.",
  "auth/network-request-failed":
    "Network error while contacting Google Authentication. Check your connection and retry.",
  "auth/user-disabled":
    "This Google account has been disabled in Firebase Authentication.",
  "auth/invalid-api-key":
    "The configured Firebase API key is invalid. Check frontend/.env.",
  "auth/operation-not-allowed":
    "This sign-in method is not enabled in your Firebase project yet. Enable it in Firebase Console → Authentication → Sign-in method.",
  "auth/email-already-in-use":
    "An account with this email already exists. Switch to Sign In instead.",
  "auth/invalid-credential":
    "Incorrect email or password. Please check your details and try again.",
  "auth/wrong-password":
    "Incorrect password. Please try again.",
  "auth/user-not-found":
    "No account found with this email. Switch to Create Account to register.",
  "auth/weak-password":
    "Password must be at least 6 characters long.",
  "auth/invalid-email":
    "Please enter a valid email address.",
  "auth/too-many-requests":
    "Too many attempts right now. Please wait a few minutes and try again.",
};

export function mapAuthError(err: unknown): FriendlyAuthError {
  if (err && typeof err === "object") {
    const maybeCode = (err as { code?: unknown }).code;
    const maybeMessage = (err as { message?: unknown }).message;

    if (typeof maybeCode === "string" && maybeCode in FIREBASE_ERROR_MAP) {
      return {
        code: maybeCode,
        message: FIREBASE_ERROR_MAP[maybeCode],
        isSilentDismiss:
          maybeCode === "auth/popup-closed-by-user" ||
          maybeCode === "auth/cancelled-popup-request",
      };
    }

    if (typeof maybeCode === "string" && typeof maybeMessage === "string") {
      return {
        code: maybeCode,
        message: maybeMessage,
      };
    }

    if (typeof maybeMessage === "string" && maybeMessage.trim() !== "") {
      return {
        code: "unknown_error",
        message: maybeMessage,
      };
    }
  }

  return {
    code: "unknown_error",
    message: "Unable to complete authentication right now. Please try again.",
  };
}
