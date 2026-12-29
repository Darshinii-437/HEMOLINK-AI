import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile as updateFirebaseProfile,
  type User,
} from "firebase/auth";
import {
  createGoogleProvider,
  getFirebaseAuth,
  getFirebaseEnvStatus,
  type FirebaseEnvStatus,
} from "../config/firebase";
import {
  notifyBackendLogout,
  submitOnboarding,
  syncBackendSession,
  updateMyProfile,
} from "../services/authApi";
import type {
  NextStep,
  OnboardingPayload,
  UpdateProfilePayload,
  UserProfile,
} from "../types/auth";
import { mapAuthError } from "../utils/authErrors";

export type AuthStatus =
  | "initializing"
  | "unauthenticated"
  | "syncing_backend"
  | "authenticated"
  | "error";

export interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  nextStep: NextStep | null;
  status: AuthStatus;
  error: string | null;
  firebaseEnv: FirebaseEnvStatus;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail?: (email: string, password: string) => Promise<boolean>;
  registerWithEmail?: (name: string, email: string, password: string) => Promise<boolean>;
  resetPassword?: (email: string) => Promise<boolean>;
  completeOnboarding: (payload: OnboardingPayload) => Promise<NextStep | null>;
  refreshSession: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  clearError: () => void;
  getToken: (forceRefresh?: boolean) => Promise<string | null>;
  applySession?: (session: import("../types/auth").SessionResponse) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const firebaseEnv = useMemo(() => getFirebaseEnvStatus(), []);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [nextStep, setNextStep] = useState<NextStep | null>(null);
  const [status, setStatus] = useState<AuthStatus>(
    firebaseEnv.configured ? "initializing" : "unauthenticated"
  );
  const [error, setError] = useState<string | null>(null);
  const currentUserRef = useRef<User | null>(null);
  const inFlightHydrationRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);

  const getToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    const user = currentUserRef.current;
    if (!user) return null;
    return user.getIdToken(forceRefresh);
  }, []);

  const hydrateFromBackend = useCallback(async (user: User): Promise<void> => {
    const active = inFlightHydrationRef.current;
    if (active && active.uid === user.uid) {
      return active.promise;
    }

    currentUserRef.current = user;
    setFirebaseUser(user);
    setStatus("syncing_backend");
    setError(null);

    const promise = (async () => {
      try {
        const session = await syncBackendSession(async (force) =>
          user.getIdToken(force)
        );
        if (currentUserRef.current?.uid !== user.uid) {
          return;
        }
        setProfile(session.user);
        setNextStep(session.nextStep);
        setStatus("authenticated");
      } catch (err) {
        if (currentUserRef.current?.uid !== user.uid) {
          return;
        }
        const mapped = mapAuthError(err);
        setProfile(null);
        setNextStep(null);
        setError(mapped.message);
        setStatus("error");
      } finally {
        if (inFlightHydrationRef.current?.uid === user.uid) {
          inFlightHydrationRef.current = null;
        }
      }
    })();

    inFlightHydrationRef.current = { uid: user.uid, promise };
    return promise;
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setStatus("unauthenticated");
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        currentUserRef.current = null;
        setFirebaseUser(null);
        setProfile(null);
        setNextStep(null);
        setStatus("unauthenticated");
        return;
      }
      void hydrateFromBackend(user);
    });

    return () => unsubscribe();
  }, [hydrateFromBackend]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setError(
        "Firebase is not configured yet. Add your VITE_FIREBASE_* values in frontend/.env and restart Vite."
      );
      return false;
    }

    setError(null);
    try {
      const provider = createGoogleProvider();
      const credential = await signInWithPopup(auth, provider);
      await hydrateFromBackend(credential.user);
      return true;
    } catch (err) {
      const mapped = mapAuthError(err);
      if (!mapped.isSilentDismiss) {
        setError(mapped.message);
      }
      return false;
    }
  }, [hydrateFromBackend]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        setError("Authentication is not configured yet.");
        return false;
      }
      setError(null);
      try {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        await hydrateFromBackend(credential.user);
        return true;
      } catch (err) {
        setError(mapAuthError(err).message);
        return false;
      }
    },
    [hydrateFromBackend]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<boolean> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        setError("Authentication is not configured yet.");
        return false;
      }
      setError(null);
      try {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateFirebaseProfile(credential.user, { displayName: name.trim() });
          await credential.user.getIdToken(true);
        }
        await hydrateFromBackend(credential.user);
        return true;
      } catch (err) {
        setError(mapAuthError(err).message);
        return false;
      }
    },
    [hydrateFromBackend]
  );

  const resetPassword = useCallback(async (email: string): Promise<boolean> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setError("Authentication is not configured yet.");
      return false;
    }
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      // Prevent account enumeration: treat user-not-found identically to success.
      if (code === "auth/user-not-found") {
        return true;
      }
      setError(mapAuthError(err).message);
      return false;
    }
  }, []);

  const completeOnboarding = useCallback(
    async (payload: OnboardingPayload): Promise<NextStep | null> => {
      setError(null);
      const session = await submitOnboarding(getToken, payload);
      setProfile(session.user);
      setNextStep(session.nextStep);
      setStatus("authenticated");
      return session.nextStep;
    },
    [getToken]
  );

  const refreshSession = useCallback(async (): Promise<void> => {
    const user = currentUserRef.current;
    if (!user) {
      setStatus("unauthenticated");
      return;
    }
    await hydrateFromBackend(user);
  }, [hydrateFromBackend]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload): Promise<UserProfile> => {
      const updated = await updateMyProfile(getToken, payload);
      setProfile(updated);
      return updated;
    },
    [getToken]
  );

  const signOut = useCallback(async (): Promise<void> => {
    const auth = getFirebaseAuth();
    const activeUser = currentUserRef.current;

    if (activeUser) {
      try {
        await notifyBackendLogout((force) => activeUser.getIdToken(force));
      } catch {
        // Always complete local Firebase sign-out even if audit endpoint is unreachable.
      }
    }

    currentUserRef.current = null;
    inFlightHydrationRef.current = null;
    setFirebaseUser(null);
    setProfile(null);
    setNextStep(null);
    setError(null);

    if (auth) {
      await firebaseSignOut(auth);
    }
    setStatus("unauthenticated");
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const applySession = useCallback(
    (session: import("../types/auth").SessionResponse) => {
      setProfile(session.user);
      setNextStep(session.nextStep);
      setStatus("authenticated");
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      nextStep,
      status,
      error,
      firebaseEnv,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      resetPassword,
      completeOnboarding,
      refreshSession,
      updateProfile,
      signOut,
      clearError,
      getToken,
      applySession,
    }),
    [
      firebaseUser,
      profile,
      nextStep,
      status,
      error,
      firebaseEnv,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      resetPassword,
      completeOnboarding,
      refreshSession,
      updateProfile,
      signOut,
      clearError,
      getToken,
      applySession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}

export { AuthContext };
