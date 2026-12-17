import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import en from "../../src/i18n/locales/en.json";

test.describe("map creator, sharing and import", () => {
  test("creates, verifies, saves, exports and re-imports a map", async ({ page }) => {
    const title = "E2E round trip";
    await page.goto("/#/create");
    await page.getByRole("button", { name: en["edit.addCar"], exact: true }).click();
    await page.getByRole("tab", { name: en["edit.details"] }).click();
    await page.getByLabel(en["edit.name"]).fill(title);
    await page.getByRole("tab", { name: en["edit.tab.check"] }).click();
    await page.getByRole("button", { name: en["edit.check"], exact: true }).click();
    await expect(page.getByText(/Verified: solvable in \d+ move/)).toBeVisible();
    await page.getByRole("button", { name: en["edit.save"], exact: true }).click();
    await expect(page.getByText(en["edit.saved"])).toBeVisible();

    // Desktop Chromium cannot share files, so Share map downloads the JSON instead.
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: en["share.share"] }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^e2e-round-trip-custom-[a-f0-9]+\.json$/);
    const path = await download.path();
    const json = await readFile(path, "utf8");
    expect(JSON.parse(json)).toMatchObject({ schemaVersion: 1, title });

    // Delete the original (two taps), then import the file back from pasted JSON.
    await page.goto("/#/my-maps");
    const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: title }) });
    // Delete lives behind the card's "More" menu.
    await card.getByRole("button", { name: `More actions for ${title}` }).click();
    await card.getByRole("button", { name: en["maps.delete"] }).click();
    await card.getByRole("button", { name: en["maps.confirmDelete"] }).click();
    await expect(page.getByText(en["maps.empty"])).toBeVisible();

    await page.getByRole("button", { name: en["import.open"] }).click();
    await page.getByLabel(en["import.paste"]).fill(json);
    await page.getByRole("button", { name: en["import.check"] }).click();
    await expect(page.getByText(/Verified: solvable in \d+ move/)).toBeVisible();
    await page.getByRole("button", { name: en["import.save"] }).click();
    await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
  });

  test("rejects text that is not a map and never shows an Add button", async ({ page }) => {
    await page.goto("/#/my-maps");
    await page.getByRole("button", { name: en["import.open"] }).click();
    await page.getByLabel(en["import.paste"]).fill("{ not json");
    await page.getByRole("button", { name: en["import.check"] }).click();
    await expect(page.getByText(en["import.notJson"])).toBeVisible();
    await expect(page.getByRole("button", { name: en["import.save"] })).toHaveCount(0);
  });
});
