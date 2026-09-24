import { doc, onSnapshot } from "firebase/firestore";
import { firebaseDb } from "./firebase";

const FALLBACK_ROOT_ADMIN_EMAILS = [
  "marketing@gondwanabrasil.com.br",
  "camila@gondwanabrasil.com.br",
  "marina@gondwanabrasil.com.br",
  "rh@gondwanabrasil.com.br",
] as const;

let rootAdminEmails: readonly string[] = FALLBACK_ROOT_ADMIN_EMAILS;

onSnapshot(
  doc(firebaseDb, "config", "admins"),
  (snapshot) => {
    const data = snapshot.data();
    const emails = Array.isArray(data?.rootEmails)
      ? data!.rootEmails.filter((v: unknown): v is string => typeof v === "string")
      : [];
    rootAdminEmails = Array.from(new Set([...FALLBACK_ROOT_ADMIN_EMAILS, ...emails]));
  },
  () => {
    rootAdminEmails = FALLBACK_ROOT_ADMIN_EMAILS;
  },
);

export const isAdminEmail = (email?: string | null): boolean =>
  !!email && rootAdminEmails.includes(email);

export const getRootAdminEmails = (): readonly string[] => rootAdminEmails;
