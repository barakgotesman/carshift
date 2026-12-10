import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { PAGE_SIZE } from "../../src/features/level-select/level-filter";
import en from "../../src/i18n/locales/en.json";

// The level pictures are decorative (aria-hidden) and building dozens of them is the slowest part of
// rendering this page in jsdom, so these behaviour tests use a stub. The real component is tested
// in board-thumb.test.tsx.
vi.mock("../../src/components/common/BoardThumb", () => ({ BoardThumb: () => null }));


/**
 * Counts level cards currently shown (each is a link to a level).
 *
 * @returns Number of level links in the results list.
 */
function cardCount(): number {
  const list = within(screen.getByRole("region", { name: en["levels.results"] })).getByRole("list");
  return within(list).getAllByRole("link").length;
}

describe("level browser", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("lists the pack with a range summary", async () => {
    window.location.hash = "#/levels";
    render(<App />);
    const total = BUILT_IN_LEVELS.length;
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

  it("filters by difficulty, keeps level numbers, and writes the filter to the URL", async () => {
    window.location.hash = "#/levels";
    const user = userEvent.setup();
    render(<App />);
    const easyCount = BUILT_IN_LEVELS.filter((l) => l.difficulty === "easy").length;
    // A band can be longer than one page; only the first page is listed.
    const shown = Math.min(easyCount, PAGE_SIZE);
    await user.click(await screen.findByRole("button", { name: `Easy (${easyCount})` }));
    expect(await screen.findByText(`Showing 1-${shown} of ${easyCount} levels`)).toBeInTheDocument();
    expect(cardCount()).toBe(shown);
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
    expect(await screen.findByText(`Showing 1-${PAGE_SIZE} of ${BUILT_IN_LEVELS.length} levels`)).toBeInTheDocument();
  });

  it("jumps to a level by number, and explains a number that does not exist", async () => {
    window.location.hash = "#/levels";
    const user = userEvent.setup();
    render(<App />);
    const input = await screen.findByRole("textbox", { name: en["levels.goTo"] });
    await user.type(input, "99999");
    await user.click(screen.getByRole("button", { name: en["levels.goToButton"] }));
    expect(await screen.findByText("There is no level 99999.")).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "3");
    await user.click(screen.getByRole("button", { name: en["levels.goToButton"] }));
    // Read the heading straight from the DOM: accessibility-tree queries are very slow in jsdom here.
    await waitFor(() => expect(document.querySelector("h1")?.getAttribute("aria-label")).toBe("Level 3"));
  });

  it("starts from the filter in the address, and ignores a bad one", async () => {
    window.location.hash = "#/levels?band=hard&page=99";
    render(<App />);
    const hardCount = BUILT_IN_LEVELS.filter((l) => l.difficulty === "hard").length;
    // An out-of-range page is clamped to the last page rather than showing an empty list.
    const lastPageStart = Math.floor((hardCount - 1) / PAGE_SIZE) * PAGE_SIZE + 1;
    expect(await screen.findByText(`Showing ${lastPageStart}-${hardCount} of ${hardCount} levels`)).toBeInTheDocument();
  });
});
