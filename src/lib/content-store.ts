import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { firebaseDb } from "./firebase";

/* ───────────── URL parsing helpers ───────────── */

/** Extracts a YouTube ID from any common URL form. Returns the input if it
 *  already looks like an ID (11 chars, no slashes). */
export function parseYoutubeId(input: string): string {
  const value = input.trim();
  if (!value) return "";
  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match) return match[1];
  }
  return value;
}

/** Extracts a Google Slides presentation ID from any URL/string. */
export function parseSlidesId(input: string): string {
  const value = input.trim();
  if (!value) return "";
  const match = value.match(/presentation\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : value;
}

/** Extracts a Google Drive file ID from any URL/string. */
export function parseDriveId(input: string): string {
  const value = input.trim();
  if (!value) return "";
  const fileMatch = value.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];
  const idParam = value.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParam) return idParam[1];
  return value;
}

export const driveEmbed = (fileId: string) =>
  `https://drive.google.com/file/d/${fileId}/preview`;

export const slidesEmbed = (presentationId: string) =>
  `https://docs.google.com/presentation/d/${presentationId}/embed?start=false&loop=false&delayms=3000`;

/** Smart embed: accepts a full URL or an ID, returns a ready-to-embed URL. */
export function smartEmbed(input: string): string {
  const value = input.trim();
  if (!value) return "";
  if (value.includes("docs.google.com/presentation")) {
    return slidesEmbed(parseSlidesId(value));
  }
  if (value.includes("drive.google.com")) {
    return driveEmbed(parseDriveId(value));
  }
  if (value.startsWith("http")) return value;
  // assume Drive file id by default
  return driveEmbed(value);
}

/* ───────────── Generic ordered collection helpers ───────────── */

export type OrderedDoc = { id: string; order: number };

export function subscribeOrdered<T extends OrderedDoc>(
  collectionName: string,
  callback: (items: T[]) => void,
): Unsubscribe {
  return onSnapshot(
    collection(firebaseDb, collectionName),
    (snapshot) => {
      const items = snapshot.docs.map(
        (d) => ({ id: d.id, ...(d.data() as object) }) as T,
      );
      items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      callback(items);
    },
    (error) => {
      console.warn(
        `[content-store] subscription to "${collectionName}" failed; using fallback data.`,
        error,
      );
      // Emit empty array so consumers exit the loading state and fall back to defaults.
      callback([]);
    },
  );
}

export async function upsertDoc<T extends { id: string }>(
  collectionName: string,
  data: T,
): Promise<void> {
  const { id, ...rest } = data;
  await setDoc(doc(firebaseDb, collectionName, id), rest, { merge: true });
}

export async function removeDoc(
  collectionName: string,
  id: string,
): Promise<void> {
  await deleteDoc(doc(firebaseDb, collectionName, id));
}

export async function reorderDocs(
  collectionName: string,
  orderedIds: string[],
): Promise<void> {
  const batch = writeBatch(firebaseDb);
  orderedIds.forEach((id, index) => {
    batch.set(
      doc(firebaseDb, collectionName, id),
      { order: index },
      { merge: true },
    );
  });
  await batch.commit();
}

export async function bulkSeed<T extends { id: string }>(
  collectionName: string,
  items: T[],
): Promise<void> {
  const batch = writeBatch(firebaseDb);
  items.forEach((item, index) => {
    const { id, ...rest } = item;
    batch.set(
      doc(firebaseDb, collectionName, id),
      { ...rest, order: index },
      { merge: true },
    );
  });
  await batch.commit();
}

/* ───────────── Collection names ───────────── */

export const COLLECTIONS = {
  modules: "content_modules",
  lessons: "content_lessons",
  onboarding: "onboarding_steps",
  documents: "internal_documents",
} as const;
