import {
  createContext,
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

import { firebaseAuth, googleProvider } from "@/lib/firebase";

type AuthProfile = {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
};

type AuthContextValue = {
  user: User | null;
  profile: AuthProfile | null;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (currentUser) => {
      setUser(currentUser);
      setIsLoading(false);
    });

    return unsubscribe;
  }, []);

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
    isLoading,
    signInWithGoogle: async () => {
      await signInWithPopup(firebaseAuth, googleProvider);
    },
    signOutUser: async () => {
      await signOut(firebaseAuth);
    },
  }), [isLoading, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
