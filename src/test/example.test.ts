import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";

let authListener: ((user: MockUser | null) => void) | undefined;
let currentUser: MockUser | null = null;

type MockUser = {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
};

vi.mock("canvas-confetti", () => ({
  default: vi.fn(),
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

describe("Gondwana learning platform", () => {
  beforeEach(() => {
    currentUser = null;
    authListener = undefined;
  });

  it("logs in, unlocks the next lesson, and signs out", async () => {
    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: /sign in with google/i }));

    const upcomingLessonButton = await screen.findByRole("button", {
      name: /narrativa e proposta de valor/i,
    });
    const futureLessonButton = screen.getByRole("button", { name: /mapa de prospecção/i });

    expect(upcomingLessonButton).toBeDisabled();
    expect(futureLessonButton).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /simulate video end/i }));

    expect(screen.getAllByRole("status")[0]).toHaveTextContent(/parabéns, nova fase liberada!/i);
    expect(screen.getByRole("button", { name: /next video/i })).toBeEnabled();
    expect(upcomingLessonButton).toBeEnabled();
    expect(futureLessonButton).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /sign in with google/i })).toBeInTheDocument();
    });
  });
});
