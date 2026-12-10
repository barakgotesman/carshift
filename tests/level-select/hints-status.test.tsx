import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { HINT_RECHARGE_MS, MAX_HINTS } from "../../src/game/hints/hint-stock";

// Level pictures are decorative and slow to build in jsdom; see level-select-page.test.tsx.
vi.mock("../../src/components/common/BoardThumb", () => ({ BoardThumb: () => null }));

/** Seeds the saved hint allowance before the app renders. */
function seedHints(count: number, anchorMs: number) {
  window.localStorage.setItem("carshift.hints", JSON.stringify({ schemaVersion: 1, count, anchorMs }));
}

describe("hints notice on the level list", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/levels";
  });

  it("says all hints are ready for a new player", async () => {
    render(<App />);
    expect(await screen.findByText(`${MAX_HINTS} of ${MAX_HINTS} hints ready`)).toBeInTheDocument();
    expect(screen.getByText("All hints are ready.")).toBeInTheDocument();
    // The rule is not spelled out: the row of seven bulbs and the countdown already show it.
    expect(screen.queryByText(/You can hold up to/)).toBeNull();
  });

  it("is a small notice, not a full panel with its own heading", async () => {
    render(<App />);
    await screen.findByText(`${MAX_HINTS} of ${MAX_HINTS} hints ready`);
    expect(screen.queryByRole("heading", { name: "Hints" })).toBeNull();
    expect(screen.queryByRole("progressbar", { name: /hints ready/ })).toBeNull();
  });

  it("shows how many are left and the countdown to the next one", async () => {
    // Two left, with the cycle started 30 minutes ago: 1 h 30 min to go.
    seedHints(2, Date.now() - HINT_RECHARGE_MS / 4);
    render(<App />);
    expect(await screen.findByText("2 of 7 hints ready")).toBeInTheDocument();
    expect(screen.getByText(/^Next hint in/)).toHaveTextContent(/^Next hint in 1:(29|30):\d{2}$/);
  });
});
