import { expect, test, type Page } from "@playwright/test";

import { visibleText } from "./locators";
import { signIn, TEST_ACCOUNTS } from "./test-account";

/** The order of the given chapters in the list (others are ignored). */
async function orderOf(page: Page, titles: string[]): Promise<string[]> {
  const links = await page
    .getByRole("list", { name: "Chapitres du livre" })
    .getByRole("link")
    .allTextContents();
  return links.map((text) => text.trim()).filter((t) => titles.includes(t));
}

async function addChapter(page: Page, title: string): Promise<string> {
  await page.goto("/chapters/new");
  await page.getByRole("textbox", { name: "Titre" }).fill(title);
  await page.getByRole("button", { name: "Ajouter le chapitre" }).click();
  await expect(page).toHaveURL(/\/chapters\/\d+$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  return new URL(page.url()).pathname;
}

test("chapters: add, refuse a duplicate, reorder, edit, delete", async ({
  page,
  browser,
}) => {
  // Several pages compiled on first visit (see relationships.spec.ts).
  test.setTimeout(90_000);
  const suffix = Date.now();
  const [first, second, third] = ["Enfance", "Mariage", "Vacances"].map(
    (word) => `${word} ${suffix}`,
  );
  const titles = [first, second, third];
  await signIn(page, TEST_ACCOUNTS.admin);

  // Each new chapter goes at the end of the book.
  const urls = [];
  for (const title of titles) urls.push(await addChapter(page, title));
  // The last one added is at the end: "Chapitre N sur N".
  await expect(
    page.getByText(/^Chapitre (\d+) sur \1$/).filter({ visible: true }),
  ).toBeVisible();

  // Same title, other case and spaces: refused, what was typed is kept.
  await page.goto("/chapters/new");
  const titleField = page.getByRole("textbox", { name: "Titre" });
  await titleField.fill(`  ${first.toUpperCase()} `);
  await page.getByRole("button", { name: "Ajouter le chapitre" }).click();
  await expect(
    visibleText(page, `Un chapitre s’appelle déjà « ${first} »`),
  ).toBeVisible();
  await expect(titleField).toHaveValue(`  ${first.toUpperCase()} `);

  // The arrows move a chapter, and the focus stays on the arrow.
  await page.goto("/chapters");
  await expect.poll(() => orderOf(page, titles)).toEqual(titles);
  const upThird = page.getByRole("button", { name: `Monter « ${third} »` });
  await upThird.click();
  await expect(
    visibleText(page, `« ${third} » est maintenant le chapitre`),
  ).toBeVisible();
  await expect
    .poll(() => orderOf(page, titles))
    .toEqual([first, third, second]);
  await expect(upThird).toBeFocused();

  // Keyboard drag and drop, through the handle: one place down. Each step
  // waits for what a screen reader would hear: dnd-kit listens to the arrows
  // only once the chapter is picked up.
  const announced = (text: string) =>
    expect(page.getByRole("status").filter({ hasText: text })).toHaveCount(1);
  await page.getByRole("button", { name: `Déplacer « ${first} »` }).focus();
  await page.keyboard.press("Space");
  await announced(`« ${first} » saisi`);
  // The arrows are listened to just after the pick-up: try again if this one
  // came too early (it then does nothing, so the chapter moves only once).
  await expect(async () => {
    await page.keyboard.press("ArrowDown");
    await expect(
      page.getByRole("status").filter({ hasText: `« ${first} » placé` }),
    ).toHaveCount(1, { timeout: 1000 });
  }).toPass();
  await announced(`« ${first} » placé en position 2`);
  await page.keyboard.press("Space");
  await expect(
    visibleText(page, `« ${first} » est maintenant le chapitre`),
  ).toBeVisible();
  await expect
    .poll(() => orderOf(page, titles))
    .toEqual([third, first, second]);

  // The order is saved.
  await page.reload();
  await expect
    .poll(() => orderOf(page, titles))
    .toEqual([third, first, second]);

  // Two editors at once: a move made on an outdated list is refused (it would
  // undo the other one), and the list is shown again as it now is.
  const otherPage = await page.context().newPage();
  await otherPage.goto("/chapters");
  await expect
    .poll(() => orderOf(otherPage, titles))
    .toEqual([third, first, second]);
  await page.getByRole("button", { name: `Descendre « ${third} »` }).click();
  await expect(
    visibleText(page, `« ${third} » est maintenant le chapitre`),
  ).toBeVisible();
  await otherPage
    .getByRole("button", { name: `Descendre « ${first} »` })
    .click();
  await expect(
    visibleText(otherPage, "Quelqu’un d’autre a modifié les chapitres"),
  ).toBeVisible();
  await expect
    .poll(() => orderOf(otherPage, titles))
    .toEqual([first, third, second]);
  await otherPage.close();

  // Edit a chapter: its description shows on its page.
  await page.goto(`${urls[1]}/edit`);
  await page
    .getByRole("textbox", { name: "Description" })
    .fill("Le mariage de Jeanne et Pierre.");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(urls[1]);
  await expect(
    visibleText(page, "Le mariage de Jeanne et Pierre."),
  ).toBeVisible();

  // A viewer sees the list, without moving anything, and cannot add.
  const viewerContext = await browser.newContext();
  const viewerPage = await viewerContext.newPage();
  await signIn(viewerPage, TEST_ACCOUNTS.viewer);
  await viewerPage.goto("/chapters");
  await expect
    .poll(() => orderOf(viewerPage, titles))
    .toEqual([first, third, second]);
  await expect(
    viewerPage.getByRole("button", { name: /^Déplacer/ }),
  ).toHaveCount(0);
  await expect(viewerPage.getByRole("button", { name: /^Monter/ })).toHaveCount(
    0,
  );
  await expect(
    viewerPage.getByRole("link", { name: "Ajouter un chapitre" }),
  ).toHaveCount(0);
  await viewerPage.goto("/chapters/new");
  await expect(viewerPage).toHaveURL("/forbidden");
  await viewerContext.close();

  // Clean up: delete the three chapters; the dialog says photos would stay.
  for (const url of urls) {
    await page.goto(url);
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("Il ne contient aucune photo.");
    await dialog.getByRole("button", { name: "Supprimer" }).click();
    await expect(page).toHaveURL("/chapters");
  }
});
