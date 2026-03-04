import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import App from "@/App";

vi.mock("canvas-confetti", () => ({
  default: vi.fn(),
}));

describe("Gondwana learning platform", () => {
  it("unlocks the next lesson after simulating the video end", () => {
    render(App());

    fireEvent.click(screen.getByRole("button", { name: /sign in with google/i }));

    const upcomingLessonButton = screen.getByRole("button", { name: /narrativa e proposta de valor/i });
    const futureLessonButton = screen.getByRole("button", { name: /mapa de prospecção/i });

    expect(upcomingLessonButton).toBeDisabled();
    expect(futureLessonButton).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /simulate video end/i }));

    expect(screen.getAllByRole("status")[0]).toHaveTextContent(/parabéns, nova fase liberada!/i);
    expect(screen.getByRole("button", { name: /next video/i })).toBeEnabled();
    expect(upcomingLessonButton).toBeEnabled();
    expect(futureLessonButton).toBeDisabled();
  });
});
