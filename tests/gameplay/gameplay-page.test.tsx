import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { getLevelById } from "../../src/data/level-packs";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { keyPlan } from "../helpers/keyboard-solution";
import en from "../../src/i18n/locales/en.json";

// jsdom cannot create a WebGL context, so the real board always falls back to its "unavailable"
// message. Loading Three.js and GSAP just to fail is the slowest part of this file, so the 3D
// modules are replaced by stand-ins that fail in the same way (BoardScene throws, as the real one
// does without WebGL). The drawing code itself is covered by the rendering tests and in the browser.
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

/**
 * jsdom has no WebGL, so these tests exercise the React/engine/session flow
 * through the keyboard path; the board shows its "unavailable" fallback.
 */
describe("gameplay page", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("plays the first level with the keyboard and shows the completion dialog", async () => {
    window.location.hash = "#/play/starter-01";
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Level 1" })).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(en["game.noWebgl"]);

    screen.getByRole("group", { name: en["game.boardLabel"] }).focus();
    // Replay the shortest solution from the keyboard, whatever the layout is.
    for (const move of keyPlan(getLevelById("starter-01")!)) {
      await user.keyboard([...move.select, ...move.steps].map((key) => `{${key}}`).join(""));
    }

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(en["complete.title"])).toBeInTheDocument();
    expect(within(dialog).getByText(/^You escaped in \d+ moves?\.$/)).toBeInTheDocument();
    // The player's own record comes first and is marked new; stars rate the run, and the shortest solution is shown beside the moves.
    expect(within(dialog).getByText(en["complete.yourBest"])).toBeInTheDocument();
    expect(within(dialog).getAllByText(en["complete.newRecord"]).length).toBeGreaterThan(0);
    // The keyboard plan steps one cell at a time, so the move count can exceed the optimum: only check a rating is shown.
    expect(within(dialog).getByRole("img", { name: /^[123] of 3 stars$/ })).toBeInTheDocument();
    expect(within(dialog).getByText(en["complete.optimalLabel"])).toBeInTheDocument();
    expect(within(dialog).getByText(`Shortest possible: ${LEVEL_OPTIMALS["starter-01"]} moves`)).toBeInTheDocument();
    // The very first clear unlocks an achievement, listed in the dialog (no separate toast on top of it).
    expect(within(dialog).getByText(en["ach.complete"])).toBeInTheDocument();
    expect(within(dialog).getByText(en["ach.first-escape.name"])).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: en["complete.next"] })).toBeInTheDocument();
  });

  it("keeps a level locked until the one before it is cleared, and points to the level the player is up to", async () => {
    window.location.hash = "#/play/starter-05";
    render(<App />);
    expect(await screen.findByRole("heading", { name: en["game.lockedTitle"] })).toBeInTheDocument();
    expect(screen.getByText("Clear level 1 first to open it.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to level 1" })).toHaveAttribute("href", "#/play/starter-01");
    // The board never mounts for a locked level.
    expect(screen.queryByRole("group", { name: en["game.boardLabel"] })).not.toBeInTheDocument();
  });

  it("lets a level that was cleared before the rule existed stay open, even past a gap", async () => {
    window.localStorage.setItem(
      "carshift.progress",
      JSON.stringify({
        schemaVersion: 1,
        levels: { "starter-05": { bestMoves: 9, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 } },
      }),
    );
    window.location.hash = "#/play/starter-05";
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Level 5" })).toBeInTheDocument();
  });

  it("supports undo and redo, and disables them at the ends of history", async () => {
    // Level 2 is only open once level 1 is cleared.
    window.localStorage.setItem(
      "carshift.progress",
      JSON.stringify({
        schemaVersion: 1,
        levels: { "starter-01": { bestMoves: 4, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 } },
      }),
    );
    window.location.hash = "#/play/starter-02";
    const user = userEvent.setup();
    render(<App />);
    // The router is a shared singleton, so wait until it has followed the hash change.
    expect(await screen.findByRole("heading", { level: 1, name: "Level 2" })).toBeInTheDocument();
    const undo = await screen.findByRole("button", { name: en["game.undo"] });
    const redo = screen.getByRole("button", { name: en["game.redo"] });
    expect(undo).toBeDisabled();
    expect(redo).toBeDisabled();

    // Play the first move of the shortest solution, one cell.
    const [first] = keyPlan(getLevelById("starter-02")!);
    screen.getByRole("group", { name: en["game.boardLabel"] }).focus();
    await user.keyboard([...first!.select, first!.steps[0]!].map((key) => `{${key}}`).join(""));
    expect(screen.getByText("Moves: 1")).toBeInTheDocument();
    expect(undo).toBeEnabled();
    await user.click(undo);
    expect(screen.getByText("Moves: 0")).toBeInTheDocument();
    expect(redo).toBeEnabled();
    await user.click(redo);
    expect(screen.getByText("Moves: 1")).toBeInTheDocument();
  });

  it("pauses and resumes: the dialog covers the board and Resume (or Escape) returns to play", async () => {
    window.location.hash = "#/play/starter-01";
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Level 1" })).toBeInTheDocument();
    expect(screen.getByText(/^Time: 0:00$/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: en["game.pause"] }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(en["pause.title"])).toBeInTheDocument();
    // The board cannot be played (or studied) while paused.
    expect(document.querySelector(".board-region")).toHaveAttribute("inert");

    await user.click(within(dialog).getByRole("button", { name: en["pause.resume"] }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector(".board-region")).not.toHaveAttribute("inert");

    await user.click(screen.getByRole("button", { name: en["game.pause"] }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("hides the timer when it is switched off in settings", async () => {
    window.localStorage.setItem(
      "carshift.settings",
      JSON.stringify({
        schemaVersion: 3,
        language: "en",
        soundEnabled: true,
        volume: 0.5,
        motion: "system",
        highContrast: false,
        showTimer: false,
      }),
    );
    window.location.hash = "#/play/starter-01";
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Level 1" })).toBeInTheDocument();
    expect(screen.queryByText(/^Time: /)).toBeNull();
  });

  it("shows a friendly message for an unknown level", async () => {
    window.location.hash = "#/play/does-not-exist";
    render(<App />);
    expect(await screen.findByText(en["game.levelNotFound"])).toBeInTheDocument();
  });
});
