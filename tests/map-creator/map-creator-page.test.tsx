import "fake-indexeddb/auto";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import en from "../../src/i18n/locales/en.json";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { levelRepository } from "../../src/storage/level-repository";

// The level pictures are decorative (aria-hidden) and building them is slow in jsdom, so these
// behaviour tests use a stub. The real component is tested in tests/level-select/board-thumb.test.tsx.
vi.mock("../../src/components/common/BoardThumb", () => ({ BoardThumb: () => null }));


/** Closes the shared connection and deletes the database between tests. */
async function wipe(): Promise<void> {
  await closeDbForTests();
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

describe("Map Creator", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await wipe();
  });
  afterEach(wipe);

  it("creates, verifies and saves a map, then lists it in My Maps", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: en["edit.title"] })).toBeInTheDocument();

    // Unverified layouts say so, and cannot be mistaken for solved ones.
    expect(screen.getByText(en["edit.stale"])).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["edit.addCar"] }));
    await user.click(screen.getByRole("tab", { name: en["edit.details"] }));
    await user.type(screen.getByLabelText(en["edit.name"]), "My first map");
    await user.click(screen.getByRole("tab", { name: en["edit.tab.check"] }));
    await user.click(screen.getByRole("button", { name: en["edit.check"] }));
    expect(await screen.findByText(/Verified: solvable in \d+ move/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: en["edit.save"] }));
    expect(await screen.findByText(en["edit.saved"])).toBeInTheDocument();
    const saved = await levelRepository.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ title: "My first map", difficulty: "easy" });

    window.location.hash = "#/my-maps";
    const heading = await screen.findByRole("heading", { level: 2, name: "My first map" });
    expect(heading).toBeInTheDocument();
    // Two-step delete.
    const card = heading.closest("li") as HTMLElement;
    await user.click(within(card).getByRole("button", { name: en["maps.delete"] }));
    await user.click(within(card).getByRole("button", { name: en["maps.confirmDelete"] }));
    expect(await screen.findByText(en["maps.empty"])).toBeInTheDocument();
  });

  it("reports an unsolvable layout and refuses to save it", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    // Move the exit so the escape car no longer lines up with it.
    await user.click(screen.getByRole("tab", { name: en["edit.exit"] }));
    await user.click(screen.getByRole("button", { name: "Position 5" }));
    // The Check tab shows how many problems there are even while another tab is open.
    await user.click(screen.getByRole("tab", { name: /Check & save \(1\)/ }));
    expect(screen.getByRole("alert")).toHaveTextContent(/does not align/);
    await user.click(screen.getByRole("button", { name: en["edit.save"] }));
    expect(await levelRepository.list()).toHaveLength(0);
  });

  it("shows one tool panel at a time and keeps what you typed when switching tabs", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    // Only the selected tab is in the tab order, and only its panel is exposed.
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
    expect(tabs.map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1"]);
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
    // The Details panel exists in the page but is hidden until its tab is selected.
    expect(screen.getByLabelText(en["edit.name"])).not.toBeVisible();

    await user.click(screen.getByRole("tab", { name: en["edit.details"] }));
    await user.type(screen.getByLabelText(en["edit.name"]), "Kept title");
    await user.click(screen.getByRole("tab", { name: en["edit.tab.vehicles"] }));
    expect(screen.getByLabelText(en["edit.name"])).not.toBeVisible();
    // The hidden panel stays mounted, so the text is still there on return.
    await user.click(screen.getByRole("tab", { name: en["edit.details"] }));
    expect(screen.getByLabelText(en["edit.name"])).toBeVisible();
    expect(screen.getByLabelText(en["edit.name"])).toHaveValue("Kept title");
  });

  it("moves between tabs with the arrow, Home and End keys", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    screen.getByRole("tab", { name: en["edit.tab.vehicles"] }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: en["edit.exit"] })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: en["edit.exit"] })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: en["edit.tab.check"] })).toHaveAttribute("aria-selected", "true");
    // Arrow keys wrap around at the ends.
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: en["edit.tab.vehicles"] })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: en["edit.tab.vehicles"] })).toHaveFocus();
  });
});
