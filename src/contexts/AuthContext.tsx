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
import { collection } from "firebase/firestore";

import { firebaseAuth, firebaseDb, googleProvider } from "@/lib/firebase";
import { ONBOARDING_STEPS as DEFAULT_ONBOARDING } from "@/components/onboarding/onboarding-data";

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
  isProfileComplete: boolean;
};

type UserDocument = {
  completedLessons?: unknown;
  onboardingProgress?: unknown;
  profileCompleted?: unknown;
  profile?: { nickname?: unknown; department?: unknown } | null;
};


const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getUserDocumentReference = (userId: string) => doc(firebaseDb, "users", userId);

const normalizeCompletedLessons = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((lessonId): lessonId is string => typeof lessonId === "string")
    : [];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [onboardingProgress, setOnboardingProgress] = useState<string[]>([]);
  const [isProfileComplete, setIsProfileComplete] = useState(false);
  const [isAuthResolved, setIsAuthResolved] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [onboardingTotal, setOnboardingTotal] = useState<number>(DEFAULT_ONBOARDING.length);


  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(firebaseDb, "onboarding_steps"),
      (snapshot) => {
        if (snapshot.size > 0) setOnboardingTotal(snapshot.size);
        else setOnboardingTotal(DEFAULT_ONBOARDING.length);
      },
    );
    return unsubscribe;
  }, []);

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
      setIsProfileComplete(false);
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
            profileCompleted: false,
          }).catch(() => {
            setCompletedLessons([]);
            setOnboardingProgress([]);
            setIsProfileComplete(false);
            setIsProfileLoading(false);
          });
          return;
        }

        const data = snapshot.data() as UserDocument;
        setCompletedLessons(normalizeCompletedLessons(data.completedLessons));
        setOnboardingProgress(normalizeCompletedLessons(data.onboardingProgress));

        // Backward-compat: existing users without the flag are considered complete
        // if they already filled key profile fields.
        const hasProfileData = Boolean(
          data.profile &&
            (typeof data.profile.nickname === "string" && data.profile.nickname.trim()) ||
            (typeof data.profile?.department === "string" && data.profile.department.trim()),
        );
        const complete = data.profileCompleted === true || hasProfileData;
        setIsProfileComplete(complete);

        // Persist the flag retroactively so we don't recompute on every load
        if (!data.profileCompleted && hasProfileData) {
          void updateDoc(userDocumentReference, { profileCompleted: true }).catch(() => {});
        }

        setIsProfileLoading(false);
      },
      () => {
        setCompletedLessons([]);
        setOnboardingProgress([]);
        setIsProfileComplete(false);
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
  const isOnboardingComplete = onboardingProgress.length >= onboardingTotal;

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
    isProfileComplete,
  }), [accessToken, completeLesson, completedLessons, isLoading, isOnboardingComplete, isProfileComplete, onboardingProgress, onboardingTotal, signInWithGoogle, signOutUser, user]);


  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
