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
  GoogleAuthProvider,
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
import { TOTAL_ONBOARDING_STEPS } from "@/components/onboarding/onboarding-data";
import { requestFreshAccessToken } from "@/lib/googleCalendarAuth";

const GCAL_TOKEN_STORAGE_KEY = "gondwana-hub:gcal-access-token";

const readStoredAccessToken = (): string | null => {
  try {
    return sessionStorage.getItem(GCAL_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

const storeAccessToken = (token: string | null) => {
  try {
    if (token) sessionStorage.setItem(GCAL_TOKEN_STORAGE_KEY, token);
    else sessionStorage.removeItem(GCAL_TOKEN_STORAGE_KEY);
  } catch {
    // sessionStorage indisponível (modo privado, etc.) — segue sem persistir
  }
};

export type UserRole = "admin" | "gestor" | "user";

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
  isGestor: boolean;
  subordinateIds: string[];
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  completeLesson: (lessonId: string) => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
};

type UserDocument = {
  name?: unknown;
  completedLessons?: unknown;
  onboardingProgress?: unknown;
  role?: unknown;
  subordinateIds?: unknown;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getUserDocumentReference = (userId: string) => doc(firebaseDb, "users", userId);

const normalizeStringArray = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];

const normalizeRole = (value: unknown): UserRole => {
  if (value === "admin" || value === "gestor" || value === "user") return value;
  return "user";
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(readStoredAccessToken);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [onboardingProgress, setOnboardingProgress] = useState<string[]>([]);
  // Nome cadastrado no Firestore (users/{uid}.name). Pode ter sido editado
  // manualmente pela pessoa ou por um admin — por isso não usamos mais
  // user.displayName (que vem direto do Google) como fonte da verdade.
  const [firestoreName, setFirestoreName] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>("user");
  const [subordinateIds, setSubordinateIds] = useState<string[]>([]);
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
      setFirestoreName(null);
      setRole("user");
      setSubordinateIds([]);
      setIsProfileLoading(false);
      return;
    }

    setIsProfileLoading(true);

    const userDocumentReference = getUserDocumentReference(user.uid);

    // Importante: não gravamos mais "name" aqui. Esse setDoc roda a cada
    // login, e se sincronizasse o nome do Google a cada vez, qualquer nome
    // editado manualmente (pela pessoa ou por um admin) seria apagado no
    // próximo login. O nome do Google só é usado como valor inicial, lá
    // embaixo, na criação do documento (primeiro acesso).
    void setDoc(
      userDocumentReference,
      {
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
            subordinateIds: [],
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
        setFirestoreName(typeof data.name === "string" && data.name ? data.name : null);
        setRole(normalizeRole(data.role));
        setSubordinateIds(normalizeStringArray(data.subordinateIds));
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
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      setAccessToken(credential.accessToken);
      // Persistido para sobreviver a um refresh de página. Continua sendo um
      // token de curta duração (~1h) sem fluxo de renovação automática: quando
      // expirar, a pessoa precisa fazer login novamente para renovar.
      storeAccessToken(credential.accessToken);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(firebaseAuth);
    storeAccessToken(null);
  }, []);

  // Renovação silenciosa do token do Google Calendar (sem popup), usando o
  // Google Identity Services. Retorna true se conseguiu um token novo.
  const refreshAccessToken = useCallback(async () => {
    const freshToken = await requestFreshAccessToken();
    if (freshToken) {
      setAccessToken(freshToken);
      storeAccessToken(freshToken);
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    if (!user) return;

    // Token de acesso do Google Calendar dura ~1h. Em vez de esperar expirar
    // e obrigar a pessoa a fazer login de novo, tentamos renovar de forma
    // silenciosa a cada 45 minutos. Se a renovação silenciosa falhar (caso
    // raro), nada quebra: o app segue com o token atual até expirar mesmo, e
    // as telas que usam o calendário já sabem mostrar o aviso de login.
    const intervalId = window.setInterval(() => {
      void refreshAccessToken();
    }, 45 * 60 * 1000);

    return () => window.clearInterval(intervalId);
  }, [user, refreshAccessToken]);

  const completeLesson = useCallback(async (lessonId: string) => {
    if (!user) return;

    await updateDoc(getUserDocumentReference(user.uid), {
      completedLessons: arrayUnion(lessonId),
    });
  }, [user]);

  const isLoading = !isAuthResolved || isProfileLoading;
  const isOnboardingComplete = onboardingProgress.length >= TOTAL_ONBOARDING_STEPS;
  const isAdmin = role === "admin" || isAdminEmail(user?.email);
  const isGestor = role === "gestor" || isAdmin;

  const value = useMemo<AuthContextValue>(() => ({
    user,
    profile: user
      ? {
           id: user.uid,
           // Prioriza o nome salvo no Firestore (pode ter sido editado); só
           // cai para o nome do Google enquanto o documento ainda carrega.
           name: firestoreName ?? user.displayName,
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
    isGestor,
    subordinateIds,
    isLoading,
    signInWithGoogle,
    signOutUser,
    completeLesson,
    refreshAccessToken,
  }), [accessToken, completeLesson, completedLessons, firestoreName, isAdmin, isGestor, isLoading, isOnboardingComplete, onboardingProgress, refreshAccessToken, role, signInWithGoogle, signOutUser, subordinateIds, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
