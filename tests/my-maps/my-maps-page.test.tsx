import "fake-indexeddb/auto";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import type { LevelDefinition } from "../../src/game/engine";
import en from "../../src/i18n/locales/en.json";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { levelRepository } from "../../src/storage/level-repository";

// The pictures are decorative and slow to build in jsdom; the real one is tested elsewhere.
vi.mock("../../src/components/common/BoardThumb", () => ({ BoardThumb: () => null }));

/** Closes the shared connection and deletes the database between tests. */
async function wipe(): Promise<void> {
  await closeDbForTests();
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

/**
 * Saves a tiny valid map: just the escape car on row 3, so blocks in the bottom rows never overlap it.
 *
 * @param n - Number used in the id and title.
 * @param extra - Fields to change.
 */
async function saveMap(n: number, extra: Partial<LevelDefinition> = {}): Promise<void> {
  await levelRepository.save(
    {
      schemaVersion: 1,
      id: `custom-test${n}`,
      title: `Map ${String.fromCharCode(64 + n)}`,
      board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
      escapeVehicleId: "escape",
      difficulty: "starter",
      vehicles: [{ id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" }],
      createdAt: "2026-12-03T10:00:00.000Z",
      ...extra,
    },
    "created",
  );
}

describe("My Maps", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    window.location.hash = "#/my-maps";
    await wipe();
  });
  afterEach(wipe);

  it("says what to do when there are no maps", async () => {
    render(<App />);
    expect(await screen.findByText(en["maps.empty"])).toBeInTheDocument();
    // No list tools for an empty list.
    expect(screen.queryByLabelText(en["maps.search"])).not.toBeInTheDocument();
  });

  it("shows each map with chips for what it is like and a count", async () => {
    await saveMap(1, {
      tags: ["generated"],
      obstacles: [
        { kind: "rock", row: 5, col: 5 },
        { kind: "wreck", row: 4, col: 0, length: 2, orientation: "horizontal" },
      ],
    });
    render(<App />);
    const card = (await screen.findByRole("heading", { level: 2, name: "Map A" })).closest("li")!;
    expect(within(card).getByText(en["difficulty.starter"])).toBeInTheDocument();
    expect(within(card).getByText("1 rock")).toBeInTheDocument();
    expect(within(card).getByText("1 broken car")).toBeInTheDocument();
    expect(within(card).getByText(en["maps.generated"])).toBeInTheDocument();
    // The project's date style, day first.
    expect(within(card).getByText("03/12/26")).toBeInTheDocument();
    expect(screen.getByText("1 map")).toBeInTheDocument();
  });

  it("keeps Play and Edit in reach and hides the rest behind More", async () => {
    await saveMap(1);
    const user = userEvent.setup();
    render(<App />);
    const card = (await screen.findByRole("heading", { level: 2, name: "Map A" })).closest("li")!;
    expect(within(card).getByRole("link", { name: en["maps.play"] })).toHaveAttribute("href", "#/play/custom-test1");
    expect(within(card).getByRole("link", { name: en["maps.edit"] })).toHaveAttribute("href", "#/create/custom-test1");
    expect(within(card).queryByRole("button", { name: en["maps.delete"] })).not.toBeInTheDocument();

    const more = within(card).getByRole("button", { name: "More actions for Map A" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    await user.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    for (const name of [en["maps.duplicate"], en["share.share"], en["share.copy"], en["maps.delete"]]) {
      expect(within(card).getByRole("button", { name })).toBeInTheDocument();
    }
    await user.click(more);
    expect(within(card).queryByRole("button", { name: en["maps.duplicate"] })).not.toBeInTheDocument();
  });

  it("duplicates a map, and deletes only after a second tap", async () => {
    await saveMap(1);
    const user = userEvent.setup();
    render(<App />);
    const heading = await screen.findByRole("heading", { level: 2, name: "Map A" });
    await user.click(within(heading.closest("li")!).getByRole("button", { name: "More actions for Map A" }));
    await user.click(within(heading.closest("li")!).getByRole("button", { name: en["maps.duplicate"] }));
    expect(await screen.findByRole("heading", { level: 2, name: "Map A (copy)" })).toBeInTheDocument();
    expect(await levelRepository.list()).toHaveLength(2);

    // Delete the original: the first tap only asks, the second removes it.
    const card = screen.getByRole("heading", { level: 2, name: "Map A" }).closest("li")!;
    await user.click(within(card).getByRole("button", { name: "More actions for Map A" }));
    await user.click(within(card).getByRole("button", { name: en["maps.delete"] }));
    expect(await levelRepository.list()).toHaveLength(2);
    await user.click(within(card).getByRole("button", { name: en["maps.confirmDelete"] }));
    await vi.waitFor(async () => expect(await levelRepository.list()).toHaveLength(1));
    expect(screen.queryByRole("heading", { level: 2, name: "Map A" })).not.toBeInTheDocument();
  });

  it("forgets a pending delete when the menu is closed", async () => {
    await saveMap(1);
    const user = userEvent.setup();
    render(<App />);
    const card = (await screen.findByRole("heading", { level: 2, name: "Map A" })).closest("li")!;
    const more = within(card).getByRole("button", { name: "More actions for Map A" });
    await user.click(more);
    await user.click(within(card).getByRole("button", { name: en["maps.delete"] }));
    expect(within(card).getByRole("button", { name: en["maps.confirmDelete"] })).toBeInTheDocument();
    await user.click(more);
    await user.click(more);
    // Back to the first step, so one stray tap never deletes anything.
    expect(within(card).getByRole("button", { name: en["maps.delete"] })).toBeInTheDocument();
  });

  it("has no search or sort for a short list", async () => {
    for (const n of [1, 2, 3]) await saveMap(n);
    render(<App />);
    await screen.findByRole("heading", { level: 2, name: "Map A" });
    expect(screen.queryByLabelText(en["maps.search"])).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: en["maps.sortName"] })).not.toBeInTheDocument();
  });

  it("offers search and sort for a longer list, and they work", async () => {
    for (const n of [1, 2, 3, 4]) await saveMap(n, { createdAt: `2026-12-0${n}T10:00:00.000Z` });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 2, name: "Map A" });

    const search = await screen.findByLabelText(en["maps.search"]);
    expect(screen.getByText("4 maps")).toBeInTheDocument();
    await user.type(search, "map c");
    expect(screen.getByText("Showing 1 of 4 maps")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Map C" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "Map A" })).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "zzz");
    expect(screen.getByText(en["maps.noMatch"])).toBeInTheDocument();

    await user.clear(search);
    await user.click(screen.getByRole("radio", { name: en["maps.sortName"] }));
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(["Map A", "Map B", "Map C", "Map D"]);
  });
});
