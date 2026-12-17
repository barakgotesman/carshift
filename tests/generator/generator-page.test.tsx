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

describe("Generator page", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await wipe();
  });
  afterEach(wipe);

  it("generates a verified map and saves it to My Maps", async () => {
    window.location.hash = "#/generate";
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: en["gen.title"] })).toBeInTheDocument();

    // A fixed seed makes the run repeatable; one map keeps the test quick.
    const seed = screen.getByLabelText(en["gen.seed"]);
    await user.clear(seed);
    await user.type(seed, "page-test");
    // "1" also exists as a rocks and broken-cars choice, so pick it inside the "how many" group.
    await user.click(within(screen.getByRole("group", { name: en["gen.count"] })).getByRole("button", { name: "1" }));
    await user.click(screen.getByRole("button", { name: en["gen.start"] }));

    expect(await screen.findByText(en["gen.complete.one"], {}, { timeout: 60_000 })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(en["gen.verified"]))).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: en["gen.save"] }));
    expect(await screen.findByRole("button", { name: en["gen.saved"] })).toBeDisabled();
    const stored = await levelRepository.list();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.tags).toContain("generated");
  }, 90_000);

  it("offers rocks and broken cars, and saves a generated map that keeps them", async () => {
    window.location.hash = "#/generate";
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: en["gen.title"] })).toBeInTheDocument();
    // Both groups start at 0 (plain boards).
    expect(within(screen.getByRole("group", { name: en["gen.rocks"] })).getByRole("button", { name: "0" })).toHaveAttribute("aria-pressed", "true");
    expect(within(screen.getByRole("group", { name: en["gen.wrecks"] })).getByRole("button", { name: "0" })).toHaveAttribute("aria-pressed", "true");

    const seed = screen.getByLabelText(en["gen.seed"]);
    await user.clear(seed);
    await user.type(seed, "blocks-page");
    await user.click(within(screen.getByRole("group", { name: en["gen.count"] })).getByRole("button", { name: "1" }));
    await user.click(within(screen.getByRole("group", { name: en["gen.rocks"] })).getByRole("button", { name: "2" }));
    await user.click(within(screen.getByRole("group", { name: en["gen.wrecks"] })).getByRole("button", { name: "1" }));
    await user.click(screen.getByRole("button", { name: en["gen.start"] }));

    expect(await screen.findByText(en["gen.complete.one"], {}, { timeout: 60_000 })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["gen.save"] }));
    expect(await screen.findByRole("button", { name: en["gen.saved"] })).toBeDisabled();
    const stored = await levelRepository.list();
    // The saved map still has its blocks after the round trip through storage.
    expect(stored[0]?.obstacles?.filter((b) => b.kind === "rock")).toHaveLength(2);
    expect(stored[0]?.obstacles?.filter((b) => b.kind === "wreck")).toHaveLength(1);
  }, 90_000);

  it("links to the generator from My Maps", async () => {
    window.location.hash = "#/my-maps";
    render(<App />);
    const link = await screen.findByRole("link", { name: en["maps.generate"] });
    expect(link).toHaveAttribute("href", "#/generate");
  });
});
