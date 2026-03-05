import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";

type MockUser = {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
};

type MockUserDocument = {
  completedLessons: string[];
  displayName?: string | null;
  email?: string | null;
};

type MockDocumentReference = {
  collection: string;
  id: string;
};

type ArrayUnionOperation = {
  __op: "arrayUnion";
  values: string[];
};

let authListener: ((user: MockUser | null) => void) | undefined;
let currentUser: MockUser | null = null;
const userDocuments = new Map<string, MockUserDocument>();
const documentListeners = new Map<string, (snapshot: { exists: () => boolean; data: () => MockUserDocument | undefined; }) => void>();
const collectionListeners = new Set<() => void>();

const buildSnapshot = (id: string) => ({
  exists: () => userDocuments.has(id),
  data: () => userDocuments.get(id),
});

const emitSnapshot = (id: string) => {
  documentListeners.get(id)?.(buildSnapshot(id));
  collectionListeners.forEach((listener) => listener());
};

vi.mock("canvas-confetti", () => ({
  default: vi.fn(),
}));

vi.mock("react-youtube", () => ({
  default: ({ onEnd, title }: { onEnd?: () => void; title?: string }) =>
    createElement(
      "button",
      {
        type: "button",
        onClick: () => onEnd?.(),
      },
      title ?? "Lesson video",
    ),
}));

vi.mock("firebase/app", () => ({
  getApp: vi.fn(() => ({ app: true })),
  getApps: vi.fn(() => []),
  initializeApp: vi.fn(() => ({ app: true })),
}));

vi.mock("firebase/analytics", () => ({
  getAnalytics: vi.fn(),
  isSupported: vi.fn(async () => false),
}));

vi.mock("firebase/auth", () => {
  const setCustomParameters = vi.fn();

  return {
    getAuth: vi.fn(() => ({ auth: true })),
    GoogleAuthProvider: vi.fn().mockImplementation(() => ({
      setCustomParameters,
    })),
    onAuthStateChanged: vi.fn((_auth, callback) => {
      authListener = callback;
      callback(currentUser);
      return vi.fn();
    }),
    signInWithPopup: vi.fn(async () => {
      currentUser = {
        uid: "user-1",
        displayName: "Test User",
        email: "test@gondwana.com",
        photoURL: null,
      };
      authListener?.(currentUser);
      return { user: currentUser };
    }),
    signOut: vi.fn(async () => {
      currentUser = null;
      authListener?.(currentUser);
    }),
  };
});

vi.mock("firebase/firestore", () => ({
  getFirestore: vi.fn(() => ({ db: true })),
  collection: vi.fn((_db, name: string) => ({ name })),
  doc: vi.fn((_db, collection: string, id: string): MockDocumentReference => ({ collection, id })),
  onSnapshot: vi.fn((reference: MockDocumentReference | { name: string }, callback: (snapshot: ReturnType<typeof buildSnapshot> | { docs: Array<{ id: string; data: () => MockUserDocument; }>; }) => void) => {
    if ("name" in reference) {
      const emitCollection = () => {
        callback({
          docs: Array.from(userDocuments.entries()).map(([id, value]) => ({
            id,
            data: () => value,
          })),
        });
      };

      collectionListeners.add(emitCollection);
      emitCollection();

      return vi.fn(() => {
        collectionListeners.delete(emitCollection);
      });
    }

    documentListeners.set(reference.id, callback as (snapshot: ReturnType<typeof buildSnapshot>) => void);
    callback(buildSnapshot(reference.id));

    return vi.fn(() => {
      documentListeners.delete(reference.id);
    });
  }),
  setDoc: vi.fn(async (reference: MockDocumentReference, value: MockUserDocument, options?: { merge?: boolean }) => {
    const currentDocument = userDocuments.get(reference.id) ?? { completedLessons: [] };
    userDocuments.set(reference.id, options?.merge
      ? {
          ...currentDocument,
          ...value,
          completedLessons: value.completedLessons ?? currentDocument.completedLessons,
        }
      : {
          completedLessons: value.completedLessons,
          displayName: value.displayName ?? null,
          email: value.email ?? null,
        });
    emitSnapshot(reference.id);
  }),
  updateDoc: vi.fn(async (reference: MockDocumentReference, value: { completedLessons: ArrayUnionOperation }) => {
    const currentDocument = userDocuments.get(reference.id) ?? { completedLessons: [] };
    const nextCompletedLessons = Array.from(new Set([
      ...currentDocument.completedLessons,
      ...value.completedLessons.values,
    ]));

    userDocuments.set(reference.id, {
      ...currentDocument,
      completedLessons: nextCompletedLessons,
    });
    emitSnapshot(reference.id);
  }),
  arrayUnion: vi.fn((...values: string[]): ArrayUnionOperation => ({
    __op: "arrayUnion",
    values,
  })),
}));

describe("Gondwana learning platform", () => {
  beforeEach(() => {
    currentUser = null;
    authListener = undefined;
    userDocuments.clear();
    documentListeners.clear();
    collectionListeners.clear();
  });

  it("creates a Firestore user document, unlocks the next lesson on video end, and signs out", async () => {
    render(App());

    fireEvent.click(await screen.findByRole("button", { name: /sign in with google/i }));

    await waitFor(() => {
      expect(userDocuments.get("user-1")).toEqual({
        completedLessons: [],
        displayName: "Test User",
        email: "test@gondwana.com",
      });
    });

    const upcomingLessonButton = await screen.findByRole("button", {
      name: /narrativa e proposta de valor/i,
    });
    const futureLessonButton = screen.getByRole("button", { name: /mapa de prospecção/i });

    expect(upcomingLessonButton).toBeDisabled();
    expect(futureLessonButton).toBeDisabled();

    fireEvent.click(await screen.findByRole("button", { name: /lesson video:/i }));

    await waitFor(() => {
      expect(userDocuments.get("user-1")).toEqual({
        completedLessons: ["gondwana-vision"],
        displayName: "Test User",
        email: "test@gondwana.com",
      });
    });

    expect(screen.getAllByRole("status")[0]).toHaveTextContent(/parabéns, você concluiu essa fase!/i);
    expect(screen.getByRole("button", { name: /next video/i })).toBeEnabled();
    expect(upcomingLessonButton).toBeEnabled();
    expect(futureLessonButton).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /sign in with google/i })).toBeInTheDocument();
    });
  });
});
