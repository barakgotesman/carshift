import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import en from "../../src/i18n/locales/en.json";
import he from "../../src/i18n/locales/he.json";
import { DEFAULT_SETTINGS } from "../../src/storage/settings-repository";

/** Saves progress for the first `n` levels, each cleared in the shortest number of moves. */
function seedProgress(n: number): void {
  const levels = Object.fromEntries(
    BUILT_IN_LEVELS.slice(0, n).map((level) => [
      level.id,
      { bestMoves: LEVEL_OPTIMALS[level.id]!, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 },
    ]),
  );
  window.localStorage.setItem("carshift.progress", JSON.stringify({ schemaVersion: 1, levels }));
}

describe("achievements page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/achievements";
  });

  it("starts with nothing unlocked for a new player", async () => {
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: en["ach.title"] })).toBeInTheDocument();
    expect(screen.getByText("0 of 50 unlocked")).toBeInTheDocument();
    expect(screen.queryByText(/already earned/)).not.toBeInTheDocument();
  });

  it("unlocks achievements for progress made before they existed, with one summary toast, and saves them", async () => {
    seedProgress(12);
    render(<App />);
    // Several at once with no run behind them: one summary instead of a pile of toasts.
    expect(await screen.findByText(/You already earned \d+ achievements/)).toBeInTheDocument();
    const saved = JSON.parse(window.localStorage.getItem("carshift.achievements") ?? "{}") as { unlocked: Record<string, string> };
    expect(Object.keys(saved.unlocked)).toEqual(expect.arrayContaining(["first-escape", "city-driver", "bullseye", "sharpshooter"]));
  });

  it("shows a ladder as one card: the highest level reached and what comes next", async () => {
    seedProgress(12);
    render(<App />);
    // 12 levels cleared: past "City Driver" (10), heading for "Daily Commuter" (25).
    const card = (await screen.findByRole("listitem", { name: /^City Driver\./ }));
    expect(within(card).getByText("Level 2 of 7")).toBeInTheDocument();
    expect(within(card).getByText(/Next: Daily Commuter/)).toBeInTheDocument();
    expect(within(card).getByText("12 of 25")).toBeInTheDocument();
    // The levels below and above are not separate cards.
    expect(screen.queryByRole("listitem", { name: /^First Escape\./ })).not.toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: /^Daily Commuter\./ })).not.toBeInTheDocument();
  });

  it("shows the first level of a ladder as locked while nothing is earned", async () => {
    render(<App />);
    const card = await screen.findByRole("listitem", { name: new RegExp(`^First Escape\\. ${en["ach.locked"]}`) });
    expect(within(card).getByText(/Next: First Escape/)).toBeInTheDocument();
  });

  it("reads naturally in Hebrew: the progress text is not forced left-to-right", async () => {
    window.localStorage.setItem("carshift.settings", JSON.stringify({ ...DEFAULT_SETTINGS, schemaVersion: 4, language: "he" }));
    seedProgress(12);
    render(<App />);
    const progress = await screen.findByText(he["ach.progress"].replace("{current}", "12").replace("{total}", "25"));
    // A forced dir="ltr" around "12 מתוך 25" would show the words in the wrong order.
    expect(progress.closest('[dir="ltr"]')).toBeNull();
  });
});

describe("achievements link in the personal area", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/me";
  });

  it("sits in the hero and shows how many are earned", async () => {
    seedProgress(12);
    render(<App />);
    const link = await screen.findByRole("link", { name: new RegExp(en["ach.view"]) });
    expect(link).toHaveAttribute("href", "#/achievements");
    expect(link).toHaveTextContent(/\d+\/50/);
  });
});
