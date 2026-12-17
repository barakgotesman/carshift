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
    // The app decides the difficulty from the solver's measurement: a one-move map is a starter.
    expect(saved[0]).toMatchObject({ title: "My first map", difficulty: "starter" });

    window.location.hash = "#/my-maps";
    const heading = await screen.findByRole("heading", { level: 2, name: "My first map" });
    expect(heading).toBeInTheDocument();
    // Two-step delete (behind the card's "More" menu).
    const card = heading.closest("li") as HTMLElement;
    await user.click(within(card).getByRole("button", { name: "More actions for My first map" }));
    await user.click(within(card).getByRole("button", { name: en["maps.delete"] }));
    await user.click(within(card).getByRole("button", { name: en["maps.confirmDelete"] }));
    expect(await screen.findByText(en["maps.empty"])).toBeInTheDocument();
  });

  it("adds, selects and deletes rocks and broken cars, then saves a map that keeps them", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });

    // A rock is added and selected at once. It has no direction, so the toolbar offers no Rotate.
    await user.click(screen.getByRole("button", { name: en["edit.rock"] }));
    const rockBar = await screen.findByRole("toolbar", { name: "Actions for Rock 1" });
    expect(within(rockBar).queryByRole("button", { name: en["edit.rotate"] })).toBeNull();
    expect(within(rockBar).queryByRole("button", { name: en["edit.makeEscapeShort"] })).toBeNull();
    expect(within(rockBar).getByRole("button", { name: en["edit.delete"] })).toBeInTheDocument();

    // A broken car can be turned, and is listed with its place on the board.
    await user.click(screen.getByRole("button", { name: en["edit.wreck"] }));
    const wreckBar = await screen.findByRole("toolbar", { name: "Actions for Broken car 1" });
    expect(within(wreckBar).getByRole("button", { name: en["edit.rotate"] })).toBeInTheDocument();
    expect(within(wreckBar).queryByRole("button", { name: en["edit.makeEscapeShort"] })).toBeNull();
    const list = screen.getByRole("list", { name: en["edit.vehicles"] });
    expect(within(list).getByRole("button", { name: /^Rock 1, row \d, column \d$/ })).toBeInTheDocument();
    expect(within(list).getByRole("button", { name: /^Broken car 1, row \d, column \d$/ })).toBeInTheDocument();

    // Deleting the broken car takes it out of the list.
    await user.click(within(wreckBar).getByRole("button", { name: en["edit.delete"] }));
    expect(within(list).queryByRole("button", { name: /^Broken car 1/ })).toBeNull();

    // Save: the map is checked with its rock on the board, and the saved map still has it.
    await user.click(screen.getByRole("tab", { name: en["edit.tab.check"] }));
    await user.click(screen.getByRole("button", { name: en["edit.check"] }));
    expect(await screen.findByText(/Verified: solvable in \d+ move/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["edit.save"] }));
    expect(await screen.findByText(en["edit.saved"])).toBeInTheDocument();
    const saved = await levelRepository.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]?.obstacles).toHaveLength(1);
    expect(saved[0]?.obstacles?.[0]?.kind).toBe("rock");
  });

  it("a change to the rocks makes an earlier check out of date", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    await user.click(screen.getByRole("tab", { name: en["edit.tab.check"] }));
    await user.click(screen.getByRole("button", { name: en["edit.check"] }));
    expect(await screen.findByText(/Verified: solvable in \d+ move/)).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: en["edit.tab.vehicles"] }));
    await user.click(screen.getByRole("button", { name: en["edit.rock"] }));
    await user.click(screen.getByRole("tab", { name: en["edit.tab.check"] }));
    // The map changed, so the old verdict no longer applies.
    expect(screen.getByText(en["edit.stale"])).toBeInTheDocument();
  });

  it("reports an unsolvable layout and refuses to save it", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    // Jam the exit lane for good: vertical trucks fill the board in reading order, and the seventh
    // lands under the first in column 2, so neither can ever move out of the escape car's way.
    await user.click(screen.getByRole("button", { name: en["edit.vertical"] }));
    for (let i = 0; i < 7; i++) await user.click(screen.getByRole("button", { name: en["edit.addTruck"] }));
    await user.click(screen.getByRole("tab", { name: en["edit.tab.check"] }));
    await user.click(screen.getByRole("button", { name: en["edit.check"] }));
    expect(await screen.findByText(en["edit.unsolvable"])).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["edit.save"] }));
    expect(await levelRepository.list()).toHaveLength(0);
  });

  it("shows actions for the selected vehicle: rotate, make escape, delete and done", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    // Nothing is selected yet, so there is no toolbar.
    expect(screen.queryByRole("toolbar")).toBeNull();

    // A newly added vehicle is selected, so its actions appear at once.
    await user.click(screen.getByRole("button", { name: en["edit.addCar"] }));
    const bar = await screen.findByRole("toolbar", { name: "Actions for Car 1" });
    for (const name of [en["edit.rotate"], en["edit.makeEscapeShort"], en["edit.delete"], en["edit.done"]]) {
      expect(within(bar).getByRole("button", { name })).toBeInTheDocument();
    }

    // Rotate turns the car (it has room), and the list stays the same.
    await user.click(within(bar).getByRole("button", { name: en["edit.rotate"] }));
    expect(screen.getByRole("toolbar")).toBeInTheDocument();

    // Done closes the toolbar.
    await user.click(within(bar).getByRole("button", { name: en["edit.done"] }));
    expect(screen.queryByRole("toolbar")).toBeNull();

    // Select it again from the list, then delete it.
    await user.click(screen.getByRole("button", { name: /^Car 1,/ }));
    await user.click(within(await screen.findByRole("toolbar")).getByRole("button", { name: en["edit.delete"] }));
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(screen.getByRole("list", { name: en["edit.vehicles"] })).not.toHaveTextContent("Car 1");
  });

  it("gives the escape vehicle only Rotate and Done, and can promote another vehicle", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    await user.click(screen.getByRole("button", { name: new RegExp(`^${en["edit.escapeName"]},`) }));
    const bar = await screen.findByRole("toolbar", { name: `Actions for ${en["edit.escapeName"]}` });
    expect(within(bar).getByRole("button", { name: en["edit.rotate"] })).toBeInTheDocument();
    // The escape vehicle can neither be deleted nor made the escape vehicle again.
    expect(within(bar).queryByRole("button", { name: en["edit.delete"] })).toBeNull();
    expect(within(bar).queryByRole("button", { name: en["edit.makeEscapeShort"] })).toBeNull();

    // Promote a new car: the toolbar follows it, and now offers only Rotate and Done.
    await user.click(screen.getByRole("button", { name: en["edit.addCar"] }));
    await user.click(within(await screen.findByRole("toolbar", { name: "Actions for Car 1" })).getByRole("button", { name: en["edit.makeEscapeShort"] }));
    expect(await screen.findByRole("toolbar", { name: `Actions for ${en["edit.escapeName"]}` })).toBeInTheDocument();
  });

  it("hides the vehicle actions on the other panels", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    await user.click(screen.getByRole("button", { name: en["edit.addCar"] }));
    expect(await screen.findByRole("toolbar")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: en["edit.exit"] }));
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("leaves the vehicles alone while the exit is being edited", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    await user.click(screen.getByRole("tab", { name: en["edit.exit"] }));
    // The board's vehicle shortcuts are off: Enter would normally pick the first vehicle.
    screen.getByRole("group", { name: en["edit.boardLabel"] }).focus();
    await user.keyboard("{Enter}");
    expect(screen.queryByText(/^Selected: /)).toBeNull();
    // Back on the vehicles panel they work again.
    await user.click(screen.getByRole("tab", { name: en["edit.tab.vehicles"] }));
    screen.getByRole("group", { name: en["edit.boardLabel"] }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByText(/^Selected: /)).toBeInTheDocument();
  });

  it("lists vehicles by readable names, not by their internal ids", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    // The items are pictures now, so what the player (and a screen reader) gets is each picture's name.
    const list = screen.getByRole("list", { name: en["edit.vehicles"] });
    const names = (): string[] => within(list).getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? "");
    expect(names().join(" | ")).toContain(en["edit.escapeName"]);
    // The internal id of the escape vehicle is "escape"; it must not be what the player reads.
    expect(names().join(" | ")).not.toMatch(/(^|\s)escape(\s|$|,)/);
    await user.click(screen.getByRole("button", { name: en["edit.addCar"] }));
    await user.click(screen.getByRole("button", { name: en["edit.addTruck"] }));
    expect(names().join(" | ")).toContain(`${en["edit.addCar"]} 1,`);
    expect(names().join(" | ")).toContain(`${en["edit.addTruck"]} 1,`);
    expect(names().join(" | ")).not.toContain("car-1");
    expect(names().join(" | ")).not.toContain("truck-1");
  });

  it("moves the exit gate with the keyboard, lines the escape car up and announces it", async () => {
    window.location.hash = "#/create";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["edit.title"] });
    await user.click(screen.getByRole("tab", { name: en["edit.exit"] }));
    // There are no side or position buttons any more: the gate is the control.
    expect(screen.queryByRole("button", { name: /^Position \d/ })).toBeNull();
    expect(screen.getByText("Exit: right side, position 3")).toBeInTheDocument();

    const gate = screen.getByRole("button", { name: /^Exit gate: right side, position 3/ });
    gate.focus();
    // Clockwise from the right side, position 3 is position 4.
    await user.keyboard("{ArrowDown}");
    expect(screen.getByText("Exit: right side, position 4")).toBeInTheDocument();
    expect(
      screen.getByText("Exit moved to the right side, position 4. The escape car was lined up with it."),
    ).toBeInTheDocument();
    // The map stays valid: no problems are listed on the Check tab label.
    expect(screen.getByRole("tab", { name: en["edit.tab.check"] })).toBeInTheDocument();

    // One undo reverts the exit and the car together.
    await user.click(screen.getByRole("button", { name: en["game.undo"] }));
    expect(screen.getByText("Exit: right side, position 3")).toBeInTheDocument();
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
