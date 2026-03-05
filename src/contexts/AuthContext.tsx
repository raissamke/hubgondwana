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

import { isAdminEmail } from "@/lib/admin";
import { firebaseAuth, firebaseDb, googleProvider } from "@/lib/firebase";

type AuthProfile = {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
};

type AuthContextValue = {
  user: User | null;
  profile: AuthProfile | null;
  completedLessons: string[];
  isAdmin: boolean;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  completeLesson: (lessonId: string) => Promise<void>;
};

type UserDocument = {
  completedLessons?: unknown;
  displayName?: unknown;
  email?: unknown;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getUserDocumentReference = (userId: string) => doc(firebaseDb, "users", userId);

const normalizeCompletedLessons = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((lessonId): lessonId is string => typeof lessonId === "string")
    : [];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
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
      setIsProfileLoading(false);
      return;
    }

    setIsProfileLoading(true);

    const userDocumentReference = getUserDocumentReference(user.uid);
    const unsubscribe = onSnapshot(
      userDocumentReference,
      (snapshot) => {
        const nextIdentity = {
          displayName: user.displayName,
          email: user.email,
        };

        if (!snapshot.exists()) {
          void setDoc(userDocumentReference, {
            ...nextIdentity,
            completedLessons: [],
          }).catch(() => {
            setCompletedLessons([]);
            setIsProfileLoading(false);
          });
          return;
        }

        const data = snapshot.data() as UserDocument;
        const nextCompletedLessons = normalizeCompletedLessons(data.completedLessons);
        const shouldSyncIdentity =
          data.displayName !== user.displayName ||
          data.email !== user.email ||
          !Array.isArray(data.completedLessons);

        if (shouldSyncIdentity) {
          void setDoc(
            userDocumentReference,
            {
              ...nextIdentity,
              completedLessons: nextCompletedLessons,
            },
            { merge: true },
          ).catch(() => undefined);
        }

        setCompletedLessons(nextCompletedLessons);
        setIsProfileLoading(false);
      },
      () => {
        setCompletedLessons([]);
        setIsProfileLoading(false);
      },
    );

    return unsubscribe;
  }, [isAuthResolved, user]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(firebaseAuth, googleProvider);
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

  const value = useMemo<AuthContextValue>(() => ({
    user,
    profile: user
      ? {
          id: user.uid,
          name: user.displayName,
          email: user.email,
          avatarUrl: user.photoURL,
        }
      : null,
    completedLessons,
    isAdmin: isAdminEmail(user?.email),
    isLoading,
    signInWithGoogle,
    signOutUser,
    completeLesson,
  }), [completeLesson, completedLessons, isLoading, signInWithGoogle, signOutUser, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
