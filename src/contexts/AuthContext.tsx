import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  arrayUnion,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from "firebase/firestore";

import { firebaseAuth, firebaseDb, googleProvider } from "@/lib/firebase";
import { EMBARQUE_LESSON_IDS } from "@/components/gondwana/gondwana-data";

type AuthProfile = {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  accessToken: string | null;
};

type AuthContextValue = {
  user: User | null;
  profile: AuthProfile | null;
  completedLessons: string[];
  onboardingProgress: string[];
  isOnboardingComplete: boolean;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  completeLesson: (lessonId: string) => Promise<void>;
};

type UserDocument = {
  completedLessons?: unknown;
  onboardingProgress?: unknown;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getUserDocumentReference = (userId: string) => doc(firebaseDb, "users", userId);

const normalizeStringArray = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];

const embarqueSet = new Set(EMBARQUE_LESSON_IDS);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [onboardingProgress, setOnboardingProgress] = useState<string[]>([]);
  const [isAuthResolved, setIsAuthResolved] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (currentUser) => {
      setUser(currentUser);
      setIsAuthResolved(true);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isAuthResolved) return;

    if (!user) {
      setCompletedLessons([]);
      setOnboardingProgress([]);
      setIsProfileLoading(false);
      return;
    }

    setIsProfileLoading(true);

    const userDocumentReference = getUserDocumentReference(user.uid);
    const unsubscribe = onSnapshot(
      userDocumentReference,
      (snapshot) => {
        if (!snapshot.exists()) {
          void setDoc(userDocumentReference, {
            completedLessons: [],
            onboardingProgress: [],
            name: user.displayName ?? null,
            email: user.email ?? null,
          }).catch(() => {
            setCompletedLessons([]);
            setOnboardingProgress([]);
            setIsProfileLoading(false);
          });
          return;
        }

        const data = snapshot.data() as UserDocument;
        setCompletedLessons(normalizeStringArray(data.completedLessons));
        setOnboardingProgress(normalizeStringArray(data.onboardingProgress));
        setIsProfileLoading(false);
      },
      () => {
        setCompletedLessons([]);
        setOnboardingProgress([]);
        setIsProfileLoading(false);
      },
    );

    return unsubscribe;
  }, [isAuthResolved, user]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(firebaseAuth, googleProvider);
    const credential = (await import("firebase/auth")).GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      setAccessToken(credential.accessToken);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(firebaseAuth);
  }, []);

  const completeLesson = useCallback(async (lessonId: string) => {
    if (!user) return;

    const ref = getUserDocumentReference(user.uid);
    const updates: Record<string, unknown> = {
      completedLessons: arrayUnion(lessonId),
    };

    // Keep onboardingProgress in sync for embarque lessons (backward compat)
    if (embarqueSet.has(lessonId)) {
      updates.onboardingProgress = arrayUnion(lessonId);
    }

    await updateDoc(ref, updates);
  }, [user]);

  const isLoading = !isAuthResolved || isProfileLoading;

  // Onboarding is complete if all embarque lessons are in completedLessons
  // OR if old onboardingProgress has all 8 (backward compat)
  const isOnboardingComplete = useMemo(() => {
    const completedSet = new Set(completedLessons);
    const allEmbarqueDone = EMBARQUE_LESSON_IDS.every((id) => completedSet.has(id));
    return allEmbarqueDone || onboardingProgress.length >= EMBARQUE_LESSON_IDS.length;
  }, [completedLessons, onboardingProgress]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    profile: user
      ? {
           id: user.uid,
           name: user.displayName,
           email: user.email,
           avatarUrl: user.photoURL,
           accessToken,
         }
      : null,
    completedLessons,
    onboardingProgress,
    isOnboardingComplete,
    isLoading,
    signInWithGoogle,
    signOutUser,
    completeLesson,
  }), [accessToken, completeLesson, completedLessons, isLoading, isOnboardingComplete, onboardingProgress, signInWithGoogle, signOutUser, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
