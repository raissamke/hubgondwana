import {
  collection,
  query,
  where,
  getDocs,
  setDoc,
  doc,
  Timestamp,
} from "firebase/firestore";
import { firebaseDb } from "./firebase";

export type InternalDocument = {
  id: string;
  title: string;
  embedUrl: string;
  version: number;
};

const DOCUMENTS: InternalDocument[] = [
  {
    id: "doc-politica-privacidade",
    title: "Política de Privacidade",
    embedUrl:
      "https://drive.google.com/file/d/17_YVqALaS6VHO6Ep3LsnQgNdPSON2IpW/preview",
    version: 1,
  },
  {
    id: "doc-codigo-conduta",
    title: "Código de Conduta",
    embedUrl:
      "https://drive.google.com/file/d/1uY3bfJBexuWyV5hDeDibkt13xaM_QjPC/preview",
    version: 1,
  },
];

export function getDocuments(): InternalDocument[] {
  return DOCUMENTS;
}

const COLLECTION = "document_acceptances";

export async function getAcceptedDocIds(userId: string): Promise<Set<string>> {
  const q = query(
    collection(firebaseDb, COLLECTION),
    where("userId", "==", userId)
  );
  const snap = await getDocs(q);
  const ids = new Set<string>();
  snap.docs.forEach((d) => ids.add(d.data().documentId));
  return ids;
}

export async function acceptDocument(
  userId: string,
  userEmail: string,
  documentId: string
): Promise<void> {
  const docRef = doc(firebaseDb, COLLECTION, `${userId}_${documentId}`);
  await setDoc(docRef, {
    userId,
    documentId,
    userEmail,
    acceptedAt: Timestamp.now(),
  });
}
