import {
  collection,
  query,
  where,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  Timestamp,
} from "firebase/firestore";
import { firebaseDb } from "./firebase";
import { smartEmbed } from "./content-store";

export type InternalDocument = {
  id: string;
  title: string;
  driveUrl: string;
  embedUrl: string;
  version: number;
  order: number;
};

export const DEFAULT_DOCUMENTS: InternalDocument[] = [
  {
    id: "doc-politica-privacidade",
    title: "Política de Privacidade",
    driveUrl:
      "https://drive.google.com/file/d/17_YVqALaS6VHO6Ep3LsnQgNdPSON2IpW/view",
    embedUrl:
      "https://drive.google.com/file/d/17_YVqALaS6VHO6Ep3LsnQgNdPSON2IpW/preview",
    version: 1,
    order: 0,
  },
  {
    id: "doc-codigo-conduta",
    title: "Código de Conduta",
    driveUrl:
      "https://drive.google.com/file/d/1uY3bfJBexuWyV5hDeDibkt13xaM_QjPC/view",
    embedUrl:
      "https://drive.google.com/file/d/1uY3bfJBexuWyV5hDeDibkt13xaM_QjPC/preview",
    version: 1,
    order: 1,
  },
];

const DOCS_COLLECTION = "internal_documents";
const COLLECTION = "document_acceptances";

export const normalizeDriveUrl = (value: string) => smartEmbed(value);

/** Realtime subscription to the internal documents catalog. */
export function subscribeToDocuments(
  callback: (documents: InternalDocument[], isFallback: boolean) => void,
  onError?: (error: unknown) => void,
) {
  return onSnapshot(
    query(collection(firebaseDb, DOCS_COLLECTION), orderBy("order", "asc")),
    (snapshot) => {
      if (snapshot.empty) {
        callback(DEFAULT_DOCUMENTS, true);
        return;
      }
      const docs = snapshot.docs.map((d) => {
        const data = d.data() as Partial<InternalDocument>;
        const driveUrl = data.driveUrl ?? "";
        return {
          id: d.id,
          title: data.title ?? "Documento",
          driveUrl,
          embedUrl: data.embedUrl ?? normalizeDriveUrl(driveUrl),
          version: typeof data.version === "number" ? data.version : 1,
          order: typeof data.order === "number" ? data.order : 0,
        } satisfies InternalDocument;
      });
      callback(docs, false);
    },
    (error) => {
      console.error("[documents] snapshot error", error);
      onError?.(error);
      callback(DEFAULT_DOCUMENTS, true);
    },
  );
}

export async function createDocument(input: {
  title: string;
  driveUrl: string;
  version: number;
  order: number;
}) {
  await addDoc(collection(firebaseDb, DOCS_COLLECTION), {
    title: input.title,
    driveUrl: input.driveUrl,
    embedUrl: normalizeDriveUrl(input.driveUrl),
    version: input.version,
    order: input.order,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
}

export async function updateDocument(
  id: string,
  input: { title: string; driveUrl: string; version: number },
) {
  await updateDoc(doc(firebaseDb, DOCS_COLLECTION, id), {
    title: input.title,
    driveUrl: input.driveUrl,
    embedUrl: normalizeDriveUrl(input.driveUrl),
    version: input.version,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteDocument(id: string) {
  await deleteDoc(doc(firebaseDb, DOCS_COLLECTION, id));
}

/** Seeds the collection with the two legacy documents (used on first admin access). */
export async function seedDefaultDocuments() {
  await Promise.all(
    DEFAULT_DOCUMENTS.map((d) =>
      setDoc(doc(firebaseDb, DOCS_COLLECTION, d.id), {
        title: d.title,
        driveUrl: d.driveUrl,
        embedUrl: d.embedUrl,
        version: d.version,
        order: d.order,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      }),
    ),
  );
}

/** Returns a set of `${documentId}` and `${documentId}_v${version}` keys accepted by the user. */
export async function getAcceptedDocKeys(userId: string): Promise<Set<string>> {
  const q = query(
    collection(firebaseDb, COLLECTION),
    where("userId", "==", userId),
  );
  const snap = await getDocs(q);
  const keys = new Set<string>();
  snap.docs.forEach((d) => {
    const data = d.data() as { documentId?: string; version?: number };
    if (!data.documentId) return;
    const version = typeof data.version === "number" ? data.version : 1;
    keys.add(`${data.documentId}_v${version}`);
  });
  return keys;
}

export type DocumentAcceptance = {
  userId: string;
  documentId: string;
  version: number;
  userEmail: string;
  acceptedAt: Date | null;
};

/** Todas as ciências registradas (usado no relatório de leitura). */
export async function getAllAcceptances(): Promise<DocumentAcceptance[]> {
  const snap = await getDocs(collection(firebaseDb, COLLECTION));
  return snap.docs.map((d) => {
    const data = d.data() as {
      userId?: string;
      documentId?: string;
      version?: number;
      userEmail?: string;
      acceptedAt?: { toDate?: () => Date };
    };
    return {
      userId: data.userId ?? "",
      documentId: data.documentId ?? "",
      version: typeof data.version === "number" ? data.version : 1,
      userEmail: data.userEmail ?? "",
      acceptedAt: data.acceptedAt?.toDate?.() ?? null,
    };
  });
}

export async function acceptDocument(
  userId: string,
  userEmail: string,
  documentId: string,
  version: number,
): Promise<void> {
  const docRef = doc(firebaseDb, COLLECTION, `${userId}_${documentId}_v${version}`);
  await setDoc(docRef, {
    userId,
    documentId,
    version,
    userEmail,
    acceptedAt: Timestamp.now(),
  });
}

