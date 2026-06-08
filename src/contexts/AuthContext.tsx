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
import { isAdminEmail } from "@/lib/admins";

export type UserRole = "admin" | "user";

type AuthProfile = {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  accessToken: string | null;
  role: UserRole;
};

type AuthContextValue = {
  user: User | null;
  profile: AuthProfile | null;
  completedLessons: string[];
  onboardingProgress: string[];
  isOnboardingComplete: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  completeLesson: (lessonId: string) => Promise<void>;
};

type UserDocument = {
  completedLessons?: unknown;
  onboardingProgress?: unknown;
  role?: unknown;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getUserDocumentReference = (userId: string) => doc(firebaseDb, "users", userId);

const normalizeStringArray = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [onboardingProgress, setOnboardingProgress] = useState<string[]>([]);
  const [role, setRole] = useState<UserRole>("user");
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
      setRole("user");
      setIsProfileLoading(false);
      return;
    }

    setIsProfileLoading(true);

    const userDocumentReference = getUserDocumentReference(user.uid);

    // Always persist/refresh basic profile info on login (merge)
    void setDoc(
      userDocumentReference,
      {
        name: user.displayName ?? null,
        email: user.email ?? null,
        avatarUrl: user.photoURL ?? null,
        lastLoginAt: new Date().toISOString(),
      },
      { merge: true },
    ).catch((err) => console.error("[auth] persist profile error", err));

    const unsubscribe = onSnapshot(
      userDocumentReference,
      (snapshot) => {
        if (!snapshot.exists()) {
          void setDoc(userDocumentReference, {
            completedLessons: [],
            onboardingProgress: [],
            name: user.displayName ?? null,
            email: user.email ?? null,
            avatarUrl: user.photoURL ?? null,
            role: isAdminEmail(user.email) ? "admin" : "user",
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
        const storedRole = data.role === "admin" ? "admin" : "user";
        setRole(storedRole);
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

    await updateDoc(getUserDocumentReference(user.uid), {
      completedLessons: arrayUnion(lessonId),
    });
  }, [user]);

  const isLoading = !isAuthResolved || isProfileLoading;
  const isOnboardingComplete = onboardingProgress.length >= 8;
  const isAdmin = role === "admin" || isAdminEmail(user?.email);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    profile: user
      ? {
           id: user.uid,
           name: user.displayName,
           email: user.email,
           avatarUrl: user.photoURL,
           accessToken,
           role,
         }
      : null,
    completedLessons,
    onboardingProgress,
    isOnboardingComplete,
    isAdmin,
    isLoading,
    signInWithGoogle,
    signOutUser,
    completeLesson,
  }), [accessToken, completeLesson, completedLessons, isAdmin, isLoading, isOnboardingComplete, onboardingProgress, role, signInWithGoogle, signOutUser, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
