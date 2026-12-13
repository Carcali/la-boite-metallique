import { expect, test, type Page } from "@playwright/test";

// Compares themes with each other rather than with fixed values, so the test
// survives palette changes and color formats (rgb, lab, oklch…).
async function bodyBackground(page: Page, colorScheme: "light" | "dark") {
  await page.emulateMedia({ colorScheme });
  await page.goto("/");
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

test.describe("theme", () => {
  test("follows the system light or dark setting", async ({ page }) => {
    const light = await bodyBackground(page, "light");
    const dark = await bodyBackground(page, "dark");
    expect(light).not.toBe(dark);
  });

  test("data-theme overrides the system setting", async ({ page }) => {
    const light = await bodyBackground(page, "light");
    await bodyBackground(page, "dark");
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "light";
    });
    const forced = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(forced).toBe(light);
  });
});
