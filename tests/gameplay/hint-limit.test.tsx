import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { HINT_RECHARGE_MS, MAX_HINTS } from "../../src/game/hints/hint-stock";

// Same stand-ins as the gameplay page test: jsdom has no WebGL, so the 3D modules are replaced.
vi.mock("../../src/game/rendering/BoardScene", () => ({
  BOARD_PADDING: 0.55,
  BoardScene: class {
    constructor() {
      throw new Error("WebGL is not available in jsdom");
    }
  },
}));
vi.mock("../../src/game/rendering/BoardRenderer", () => ({ BoardRenderer: class {} }));
vi.mock("../../src/game/rendering/VehicleMeshFactory", () => ({ VehicleMeshFactory: class {} }));
vi.mock("../../src/game/rendering/AnimationController", () => ({ AnimationController: class {} }));

/** Seeds the saved hint allowance before the app renders. */
function seedHints(count: number, anchorMs: number) {
  window.localStorage.setItem("carshift.hints", JSON.stringify({ schemaVersion: 1, count, anchorMs }));
}

/** The hint key. Its name is "Hint" plus a screen-reader line with the count. */
const hintKey = () => screen.getByRole("button", { name: /^Hint\b/ });

describe("hint limit on the game screen", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/play/starter-01";
  });

  it("shows how many hints are left, starting from a full allowance", async () => {
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Level 1" });
    expect(hintKey()).toHaveAccessibleName(`Hint ${MAX_HINTS} of ${MAX_HINTS} hints left`);
  });

  it("spends one hint when a hint is shown and saves the new count", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Level 1" });
    await user.click(hintKey());
    await waitFor(() => expect(hintKey()).toHaveAccessibleName(`Hint ${MAX_HINTS - 1} of ${MAX_HINTS} hints left`));
    expect(JSON.parse(window.localStorage.getItem("carshift.hints") ?? "{}")).toMatchObject({ count: MAX_HINTS - 1 });
    // The key shows only the count: the countdown to the next hint lives on the levels screen.
    expect(screen.queryByText(/^\d:\d{2}:\d{2}$/)).toBeNull();
  });

  it("does not charge again for the hint that is already on the board", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Level 1" });
    await user.click(hintKey());
    await waitFor(() => expect(hintKey()).toHaveAccessibleName(`Hint ${MAX_HINTS - 1} of ${MAX_HINTS} hints left`));
    await user.click(hintKey());
    // Give the second (free) request time to finish, then check nothing more was spent.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(hintKey()).toHaveAccessibleName(`Hint ${MAX_HINTS - 1} of ${MAX_HINTS} hints left`);
  });

  it("explains when no hints are left and does not spend or go negative", async () => {
    seedHints(0, Date.now());
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Level 1" });
    expect(hintKey()).toHaveAccessibleName("Hint 0 of 5 hints left");
    await user.click(hintKey());
    expect(await screen.findByText(/^No hints left\. The next one is ready in \d:\d{2}:\d{2}\.$/)).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem("carshift.hints") ?? "{}")).toMatchObject({ count: 0 });
  });

  it("credits a hint that recharged while the app was closed", async () => {
    // Empty, with the cycle having started a little over 2 hours ago: one hint was earned.
    seedHints(0, Date.now() - HINT_RECHARGE_MS - 60_000);
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Level 1" });
    expect(hintKey()).toHaveAccessibleName("Hint 1 of 5 hints left");
  });
});
