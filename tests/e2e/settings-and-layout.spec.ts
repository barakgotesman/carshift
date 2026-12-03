import { expect, test } from "@playwright/test";
import en from "../../src/i18n/locales/en.json";

test.describe("settings", () => {
  test("switching to Hebrew sets rtl and lang, and back to English restores ltr", async ({ page }) => {
    await page.goto("/#/settings");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("dir", "ltr");
    await page.getByRole("button", { name: en["lang.he"] }).click();
    await expect(html).toHaveAttribute("dir", "rtl");
    await expect(html).toHaveAttribute("lang", "he");
    await page.getByRole("button", { name: en["lang.en"] }).click();
    await expect(html).toHaveAttribute("dir", "ltr");
  });

  test("the puzzle grid is not mirrored in Hebrew", async ({ page }) => {
    await page.goto("/#/settings");
    await page.getByRole("button", { name: en["lang.he"] }).click();
    await page.goto("/#/play/starter-01");
    // The direction keys keep screen directions (left stays left) regardless of text direction.
    const deck = page.locator(".deck > div").first();
    await expect(deck).toHaveAttribute("dir", "ltr");
  });

  test("sound and reduced-motion choices survive a reload", async ({ page }) => {
    await page.goto("/#/settings");
    const sound = page.getByRole("switch", { name: en["settings.sound"] });
    await expect(sound).toBeChecked();
    await sound.click();
    await page.getByRole("button", { name: en["settings.motionReduced"] }).click();
    await page.reload();
    await expect(page.getByRole("switch", { name: en["settings.sound"] })).not.toBeChecked();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  });
});

/** Widths from the brief: small phone, common phones, large phone, tablets, desktop. */
const WIDTHS = [320, 360, 390, 430, 768, 1024, 1440];

test.describe("responsive layout", () => {
  for (const width of WIDTHS) {
    test(`no horizontal scrolling at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const route of ["/", "/levels", "/my-maps", "/settings", "/create", "/play/starter-01"]) {
        await page.goto(`/#${route}`);
        await page.waitForLoadState("networkidle");
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${route} overflows horizontally`).toBeLessThanOrEqual(0);
      }
    });
  }

  test("the play screen fits a phone without vertical scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await page.goto("/#/play/starter-01");
    await page.waitForLoadState("networkidle");
    const extra = await page.evaluate(
      () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
    );
    expect(extra).toBeLessThanOrEqual(1);
  });
});
