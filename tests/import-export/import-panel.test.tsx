import "fake-indexeddb/auto";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import en from "../../src/i18n/locales/en.json";
import { levelToJson } from "../../src/services/import-export/level-share";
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

describe("Import map panel", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await wipe();
  });
  afterEach(wipe);

  it("previews a pasted map, then adds it only after confirmation", async () => {
    const title = "<img src=x onerror=alert(1)>";
    const level = { ...BUILT_IN_LEVELS[0]!, id: "friend-map", title };
    window.location.hash = "#/my-maps";
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole("button", { name: en["import.open"] }));
    await user.click(screen.getByLabelText(en["import.paste"]));
    await user.paste(levelToJson(level));
    await user.click(screen.getByRole("button", { name: en["import.check"] }));

    // The solver verdict and preview appear; nothing is saved yet.
    expect(await screen.findByText(/Verified: solvable in \d+ move/)).toBeInTheDocument();
    expect(await levelRepository.list()).toEqual([]);

    // Hostile text is shown as text, never parsed as HTML.
    expect(screen.getByRole("heading", { level: 3, name: title })).toBeInTheDocument();
    expect(document.querySelector("img[src='x']")).toBeNull();

    await user.click(screen.getByRole("button", { name: en["import.save"] }));
    expect(await screen.findByRole("heading", { level: 2, name: title })).toBeInTheDocument();
    expect(await levelRepository.getById("friend-map")).toBeDefined();
  });

  it("explains why a file cannot be imported", async () => {
    window.location.hash = "#/my-maps";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: en["import.open"] }));
    await user.click(screen.getByLabelText(en["import.paste"]));
    await user.paste("{ nope");
    await user.click(screen.getByRole("button", { name: en["import.check"] }));
    expect(await screen.findByText(en["import.notJson"])).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: en["import.save"] })).toBeNull();
  });
});
