import { expect, test } from "@playwright/test";
import { getLevelById } from "../../src/data/level-packs";
import en from "../../src/i18n/locales/en.json";
import { keyPlan } from "../helpers/keyboard-solution";

/**
 * Turns a message template such as "Try moving {name} to the highlighted spot."
 * into a regular expression, so tests do not hard-code interpolated values.
 *
 * @param template - A locale string with `{placeholders}`.
 * @returns A matching pattern.
 */
function fromTemplate(template: string): RegExp {
  const escaped = template.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  return new RegExp(escaped.replace(/\{\w+\}/g, ".+"));
}

/**
 * Saves progress with level 1 cleared, before the page loads, so level 2 is open (levels open in order).
 *
 * @param page - The Playwright page to seed.
 */
async function clearLevelOne(page: import("@playwright/test").Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "carshift.progress",
      JSON.stringify({
        schemaVersion: 1,
        levels: { "starter-01": { bestMoves: 4, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 } },
      }),
    );
  });
}

test.describe("gameplay", () => {
  test("solves level 1 from the keyboard and shows the completion dialog", async ({ page }) => {
    await page.goto("/#/play/starter-01");
    const board = page.getByRole("group", { name: en["game.boardLabel"] });
    await board.focus();
    // Replay the shortest solution from the keyboard, whatever the layout is.
    for (const move of keyPlan(getLevelById("starter-01")!)) {
      for (const key of [...move.select, ...move.steps]) await page.keyboard.press(key);
    }

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText(en["complete.title"])).toBeVisible({ timeout: 10_000 });
    await expect(dialog.getByRole("link", { name: en["complete.next"] })).toBeVisible();
  });

  test("undo, redo and restart keep the move counter in step", async ({ page }) => {
    await clearLevelOne(page);
    await page.goto("/#/play/starter-02");
    await page.getByRole("group", { name: en["game.boardLabel"] }).focus();
    const [first] = keyPlan(getLevelById("starter-02")!);
    for (const key of [...first!.select, first!.steps[0]!]) await page.keyboard.press(key);
    await expect(page.getByText("Moves: 1")).toBeAttached();

    await page.getByRole("button", { name: en["game.undo"] }).click();
    await expect(page.getByText("Moves: 0")).toBeAttached();
    await page.getByRole("button", { name: en["game.redo"] }).click();
    await expect(page.getByText("Moves: 1")).toBeAttached();
    await page.getByRole("button", { name: en["game.restart"] }).click();
    await expect(page.getByText("Moves: 0")).toBeAttached();
  });

  test("a hint names a vehicle to move", async ({ page }) => {
    await clearLevelOne(page);
    await page.goto("/#/play/starter-02");
    await page.getByRole("button", { name: en["game.hint"] }).click();
    await expect(page.getByText(fromTemplate(en["game.hintMove"]))).toBeVisible();
  });

  test("dragging the board does not scroll the page", async ({ page }) => {
    await clearLevelOne(page);
    await page.goto("/#/play/starter-02");
    const canvas = page.locator("canvas").first();
    await expect(canvas).toBeVisible();
    // This CSS property is what stops a finger drag from scrolling instead of sliding a vehicle.
    await expect(canvas).toHaveCSS("touch-action", "none");
  });
});
