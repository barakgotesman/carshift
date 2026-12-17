import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { router } from "../../src/app/routes";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { PAGE_SIZE } from "../../src/features/level-select/level-filter";
import en from "../../src/i18n/locales/en.json";

// The level pictures are decorative (aria-hidden) and building dozens of them is the slowest part of
// rendering this page in jsdom, so these behaviour tests use a stub. The real component is tested
// in board-thumb.test.tsx.
vi.mock("../../src/components/common/BoardThumb", () => ({ BoardThumb: () => null }));


/**
 * Counts level cards currently shown (open ones are links, locked ones are not).
 *
 * @returns Number of level links in the results list.
 */
function cardCount(): number {
  const list = within(screen.getByRole("region", { name: en["levels.results"] })).getByRole("list");
  return within(list).getAllByRole("listitem").length;
}

/**
 * Saves progress with the first `n` levels cleared, so the player is up to level n + 1.
 *
 * @param n - How many levels, from the start of the pack, are cleared.
 */
function clearFirst(n: number): void {
  const done = { bestMoves: 99, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 };
  const levels = Object.fromEntries(BUILT_IN_LEVELS.slice(0, n).map((level) => [level.id, done]));
  window.localStorage.setItem("carshift.progress", JSON.stringify({ schemaVersion: 1, levels }));
}

describe("level browser", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    // The app's router is shared by every test in this file. Start each one from the home route, so setting
    // the address hash always reads as a real navigation (the previous test may have ended on /levels too).
    await router.navigate("/");
  });

  it("lists only the open levels with a range summary", async () => {
    clearFirst(50);
    window.location.hash = "#/levels";
    render(<App />);
    // 50 cleared plus the next one: locked levels are not counted or listed.
    const total = 51;
    // The pack is larger than one page, so only the first page is listed and a pager is shown.
    expect(await screen.findByText(`Showing 1-${PAGE_SIZE} of ${total} levels`)).toBeInTheDocument();
    expect(cardCount()).toBe(PAGE_SIZE);
    expect(screen.getByRole("navigation", { name: en["levels.pagination"] })).toBeInTheDocument();
  });

  it("rates solved levels with stars derived from the best move count", async () => {
    // Shortest solutions: starter-01 is 4 moves, starter-02 is 4, starter-03 is 5.
    const entry = (bestMoves: number) => ({ bestMoves, completedAt: "2026-01-01T00:00:00.000Z", completions: 1 });
    window.localStorage.setItem(
      "carshift.progress",
      JSON.stringify({
        schemaVersion: 1,
        levels: { "starter-01": entry(4), "starter-02": entry(9), "starter-03": entry(6) },
      }),
    );
    window.location.hash = "#/levels";
    render(<App />);
    const results = await screen.findByRole("region", { name: en["levels.results"] });
    const links = within(results).getAllByRole("link");
    expect(links[0]).toHaveAccessibleName(/3 of 3 stars$/);
    expect(links[1]).toHaveAccessibleName(/1 of 3 stars$/);
    expect(links[2]).toHaveAccessibleName(/2 of 3 stars$/);
    // An unsolved level carries no rating.
    expect(links[3]).not.toHaveAccessibleName(/stars/);
  });

  it("opens levels in order: cleared levels and the next one are links, and only one locked level is shown", async () => {
    clearFirst(2);
    window.location.hash = "#/levels";
    render(<App />);
    const results = await screen.findByRole("region", { name: en["levels.results"] });
    // Levels 1 and 2 are cleared and level 3 is next: three links, then one greyed-out locked card.
    expect(within(results).getAllByRole("link")).toHaveLength(3);
    expect(within(results).getByRole("link", { name: /^Play level 3:/ })).toBeInTheDocument();
    expect(within(results).getByRole("img", { name: "Level 4: locked. Clear level 3 first." })).toBeInTheDocument();
    expect(cardCount()).toBe(4);
    // Everything further ahead stays hidden, and so do the difficulties that have no open level yet.
    expect(screen.getByText(`${BUILT_IN_LEVELS.length - 3} more levels open as you clear these.`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Starter (3)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Easy/ })).not.toBeInTheDocument();
  });

  it("filters by difficulty, keeps level numbers, and writes the filter to the URL", async () => {
    clearFirst(50);
    window.location.hash = "#/levels";
    const user = userEvent.setup();
    render(<App />);
    // Only the first 51 levels are open, so only part of the easy band can be chosen.
    const easyCount = BUILT_IN_LEVELS.slice(0, 51).filter((l) => l.difficulty === "easy").length;
    const shown = Math.min(easyCount, PAGE_SIZE);
    await user.click(await screen.findByRole("button", { name: `Easy (${easyCount})` }));
    expect(await screen.findByText(`Showing 1-${shown} of ${easyCount} levels`)).toBeInTheDocument();
    // The cards plus the one greyed-out next level, which is also easy.
    expect(cardCount()).toBe(shown + 1);
    expect(window.location.hash).toContain("band=easy");
    // The first easy level keeps its pack number, it is not renumbered from 1.
    const firstEasyNumber = BUILT_IN_LEVELS.findIndex((l) => l.difficulty === "easy") + 1;
    const results = screen.getByRole("region", { name: en["levels.results"] });
    expect(within(results).getAllByRole("link")[0]).toHaveAccessibleName(new RegExp(`^Play level ${firstEasyNumber}:`));
  });

  it("shows an empty state and clears filters", async () => {
    window.location.hash = "#/levels";
    const user = userEvent.setup();
    render(<App />);
    // Nothing is solved on a fresh profile, so "Done" is empty.
    await user.click(await screen.findByRole("button", { name: en["levels.statusDone"] }));
    expect(await screen.findByText(en["levels.empty"], { selector: "p:not([role])" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["levels.clear"] }));
    expect(await screen.findByText(en["levels.showing.one"])).toBeInTheDocument();
  });

  it("starts from the filter in the address, and ignores a bad one", async () => {
    // Everything up to the end of the hard band is cleared, so all of it is open (the pack grows, so count it).
    clearFirst(BUILT_IN_LEVELS.map((l) => l.difficulty).lastIndexOf("hard") + 1);
    window.location.hash = "#/levels?band=hard&page=99";
    render(<App />);
    const hardCount = BUILT_IN_LEVELS.filter((l) => l.difficulty === "hard").length;
    // An out-of-range page is clamped to the last page rather than showing an empty list.
    const lastPageStart = Math.floor((hardCount - 1) / PAGE_SIZE) * PAGE_SIZE + 1;
    expect(await screen.findByText(`Showing ${lastPageStart}-${hardCount} of ${hardCount} levels`)).toBeInTheDocument();
  });
});
