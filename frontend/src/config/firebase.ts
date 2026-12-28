import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  type Auth,
} from "firebase/auth";

export interface FirebaseEnvStatus {
  configured: boolean;
  missingKeys: string[];
  emulatorEnabled: boolean;
}

const REQUIRED_ENV_ENTRIES: Array<[string, string | undefined]> = [
  ["VITE_FIREBASE_API_KEY", import.meta.env.VITE_FIREBASE_API_KEY],
  ["VITE_FIREBASE_AUTH_DOMAIN", import.meta.env.VITE_FIREBASE_AUTH_DOMAIN],
  ["VITE_FIREBASE_PROJECT_ID", import.meta.env.VITE_FIREBASE_PROJECT_ID],
  ["VITE_FIREBASE_APP_ID", import.meta.env.VITE_FIREBASE_APP_ID],
];

export function getFirebaseEnvStatus(): FirebaseEnvStatus {
  const missingKeys = REQUIRED_ENV_ENTRIES.filter(
    ([, val]) => !val || val.trim() === "" || val.includes("replace-with")
  ).map(([key]) => key);

  const emulatorEnabled =
    import.meta.env.DEV &&
    String(import.meta.env.VITE_USE_FIREBASE_EMULATOR).toLowerCase() === "true";

  return {
    configured: missingKeys.length === 0 || emulatorEnabled,
    missingKeys,
    emulatorEnabled,
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let emulatorConnected = false;

export function getFirebaseAuth(): Auth | null {
  const status = getFirebaseEnvStatus();
  if (!status.configured) {
    return null;
  }

  if (cachedAuth) {
    return cachedAuth;
  }

  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "demo-emulator-key",
    authDomain:
      import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
      `${import.meta.env.VITE_FIREBASE_PROJECT_ID || "hemolink-dev"}.firebaseapp.com`,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "hemolink-dev",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:000000000000:web:localemulator",
  };

  cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  cachedAuth = getAuth(cachedApp);

  if (status.emulatorEnabled && !emulatorConnected) {
    const emulatorUrl =
      import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL || "http://127.0.0.1:9099";
    connectAuthEmulator(cachedAuth, emulatorUrl, { disableWarnings: true });
    emulatorConnected = true;
  }

  return cachedAuth;
}

export function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export function isFirebaseReady(): boolean {
  return getFirebaseEnvStatus().configured;
}

export { cachedApp as firebaseApp };
