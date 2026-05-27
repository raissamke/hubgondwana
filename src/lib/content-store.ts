import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  setDoc,
  writeBatch,
} from "firebase/firestore";

import { firebaseDb } from "@/lib/firebase";
import { modules as defaultModules } from "@/components/gondwana/gondwana-data";
import type {
  Lesson,
  LessonContentType,
  LibraryDocument,
  Module,
} from "@/components/gondwana/gondwana-data";

export type StoredModule = Module & { order: number };
export type { Lesson, LessonContentType, LibraryDocument, Module };

const COLLECTION = "content_modules";

/** Extract YouTube video ID from a full URL or return the value if it already looks like an ID. */
export const parseYoutubeId = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  // Already an ID (11 chars, no slashes)
  if (/^[\w-]{10,15}$/.test(trimmed) && !trimmed.includes("/")) return trimmed;

  const patterns = [
    /youtube\.com\/watch\?v=([\w-]{10,15})/,
    /youtu\.be\/([\w-]{10,15})/,
    /youtube\.com\/embed\/([\w-]{10,15})/,
    /youtube\.com\/shorts\/([\w-]{10,15})/,
  ];
  for (const p of patterns) {
    const m = trimmed.match(p);
    if (m) return m[1];
  }
  return trimmed;
};

/** Normalize Google Slides/Drive links to embeddable preview URLs. Returns input unchanged if no match. */
export const smartEmbed = (value: string): string => {
  const v = value.trim();
  if (!v) return "";
  // Google Slides
  const slidesMatch = v.match(/docs\.google\.com\/presentation\/d\/([\w-]+)/);
  if (slidesMatch) {
    return `https://docs.google.com/presentation/d/${slidesMatch[1]}/embed?start=false&loop=false&delayms=3000`;
  }
  // Google Drive file
  const driveMatch = v.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (driveMatch) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }
  return v;
};

/** Detects whether a string looks like a Google Drive / Slides URL (i.e. not YouTube). */
export const isDriveOrSlidesUrl = (value: string): boolean => {
  const v = value.trim();
  if (!v) return false;
  return /drive\.google\.com|docs\.google\.com/.test(v);
};

/**
 * Parse a user-provided video source (YouTube URL/ID or Google Drive/Slides URL).
 * Returns either a videoId (YouTube) or a videoEmbedUrl (Drive/Slides).
 */
export const parseVideoSource = (
  value: string,
): { videoId?: string; videoEmbedUrl?: string } => {
  const v = value.trim();
  if (!v) return { videoId: "", videoEmbedUrl: "" };
  if (isDriveOrSlidesUrl(v)) {
    return { videoId: "", videoEmbedUrl: smartEmbed(v) };
  }
  return { videoId: parseYoutubeId(v), videoEmbedUrl: "" };
};


export const subscribeContentModules = (cb: (modules: StoredModule[]) => void) => {
  const q = query(collection(firebaseDb, COLLECTION), orderBy("order", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      const list: StoredModule[] = snap.docs.map((d) => {
        const data = d.data() as Partial<StoredModule>;
        return {
          id: d.id,
          title: data.title ?? "Sem título",
          summary: data.summary ?? "",
          order: typeof data.order === "number" ? data.order : 0,
          lessons: Array.isArray(data.lessons) ? (data.lessons as Lesson[]) : [],
        };
      });
      cb(list);
    },
    () => cb([]),
  );
};

export const saveContentModule = async (module: StoredModule) => {
  const ref = doc(firebaseDb, COLLECTION, module.id);
  await setDoc(ref, {
    title: module.title,
    summary: module.summary,
    order: module.order,
    lessons: module.lessons,
  });
};

export const deleteContentModule = async (id: string) => {
  await deleteDoc(doc(firebaseDb, COLLECTION, id));
};

export const reorderModules = async (ordered: StoredModule[]) => {
  const batch = writeBatch(firebaseDb);
  ordered.forEach((m, idx) => {
    batch.set(doc(firebaseDb, COLLECTION, m.id), {
      title: m.title,
      summary: m.summary,
      order: idx,
      lessons: m.lessons,
    });
  });
  await batch.commit();
};

export const seedDefaultsToFirestore = async () => {
  const batch = writeBatch(firebaseDb);
  defaultModules.forEach((m, idx) => {
    batch.set(doc(firebaseDb, COLLECTION, m.id), {
      title: m.title,
      summary: m.summary,
      order: idx,
      lessons: m.lessons,
    });
  });
  await batch.commit();
};

export const defaultModulesAsStored = (): StoredModule[] =>
  defaultModules.map((m, idx) => ({ ...m, order: idx }));

export const createEmptyLesson = (): Lesson => ({
  id: `lesson-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
  title: "Nova aula",
  description: "",
  material: "",
  duration: "00:00",
  contentType: "video",
});

export const createEmptyModule = (order: number): StoredModule => ({
  id: `module-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
  title: "Novo módulo",
  summary: "",
  order,
  lessons: [createEmptyLesson()],
});
