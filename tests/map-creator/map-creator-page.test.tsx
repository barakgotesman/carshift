import "fake-indexeddb/auto";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import en from "../../src/i18n/locales/en.json";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { levelRepository } from "../../src/storage/level-repository";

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
    await user.type(screen.getByLabelText(en["edit.name"]), "My first map");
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
    await user.click(screen.getByRole("button", { name: "Position 5" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/does not align/);
    await user.click(screen.getByRole("button", { name: en["edit.save"] }));
    expect(await levelRepository.list()).toHaveLength(0);
  });
});
