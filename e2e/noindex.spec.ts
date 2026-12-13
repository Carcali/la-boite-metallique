import { expect, test } from "@playwright/test";

// CLAUDE.md, rule 9: the site must never be indexed.
test.describe("search engines are kept out", () => {
  test("pages send the X-Robots-Tag header", async ({ request }) => {
    const response = await request.get("/");
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  });

  test("robots.txt disallows everything", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(await response.text()).toContain("Disallow: /");
  });

  test("pages carry a noindex meta tag and French lang", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });
});
