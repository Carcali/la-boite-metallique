import { expect, test, type Page } from "@playwright/test";

import { visibleText } from "./locators";
import { signIn, TEST_ACCOUNTS } from "./test-account";

/** The id of the person a link points to, read from its href. */
async function personUrl(page: Page, name: string): Promise<string> {
  const href = await page
    .getByRole("region", { name: "Famille" })
    .getByRole("link", { name, exact: true })
    .first()
    .getAttribute("href");
  expect(href).toMatch(/^\/people\/\d+$/);
  return href!;
}

/** Adds a relative created on the spot, from the person's page. */
async function addNewRelative(
  page: Page,
  addLabel: string,
  firstName: string,
  lastName: string,
) {
  await page.getByRole("link", { name: addLabel }).click();
  await page.getByRole("radio", { name: "Une nouvelle fiche" }).check();
  await page.getByRole("textbox", { name: "Prénom" }).fill(firstName);
  await page.getByRole("textbox", { name: "Nom", exact: true }).fill(lastName);
  await page.getByRole("button", { name: addLabel }).click();
}

test("family links: add, deduce siblings, edit, remove", async ({
  page,
  browser,
}) => {
  // A long journey (five records, about fifteen pages): more than the default
  // 30 s on a dev server that compiles each page on first visit.
  test.setTimeout(90_000);
  // Unique name, so the test does not depend on what the database holds.
  const lastName = `Famille${Date.now()}`;
  const family = page.getByRole("region", { name: "Famille" });
  await signIn(page, TEST_ACCOUNTS.admin);

  // The person whose family is built.
  await page.goto("/people/new");
  await page.getByRole("textbox", { name: "Prénom" }).fill("Jeanne");
  await page.getByRole("textbox", { name: "Nom", exact: true }).fill(lastName);
  await page.getByRole("button", { name: "Ajouter la personne" }).click();
  await expect(page).toHaveURL(/\/people\/\d+$/);
  const jeanneUrl = new URL(page.url()).pathname;
  await expect(family).toContainText("Aucun parent renseigné.");

  // A parent and a child, created with the link.
  await addNewRelative(page, "Ajouter un parent", "Pierre", lastName);
  await expect(page).toHaveURL(jeanneUrl);
  await expect(family).toContainText(`Pierre ${lastName}`);
  await addNewRelative(page, "Ajouter un enfant", "Paul", lastName);
  await expect(page).toHaveURL(jeanneUrl);
  await expect(family).toContainText(`Paul ${lastName}`);
  const pierreUrl = await personUrl(page, `Pierre ${lastName}`);
  const paulUrl = await personUrl(page, `Paul ${lastName}`);

  // Another child of Pierre is Jeanne's sibling: deduced, not stored.
  await page.goto(pierreUrl);
  await addNewRelative(page, "Ajouter un enfant", "Luc", lastName);
  await expect(page).toHaveURL(pierreUrl);
  await page.goto(jeanneUrl);
  await expect(family).toContainText(`Luc ${lastName}`);
  await expect(family).toContainText(`Parent commun : Pierre ${lastName}`);
  const lucUrl = await personUrl(page, `Luc ${lastName}`);

  // A union with her own child is refused; what was typed is kept.
  await page.getByRole("link", { name: "Ajouter une union" }).click();
  await page
    .getByRole("combobox", { name: "Personne" })
    .fill(`Paul ${lastName}`);
  const unionDate = page.getByRole("group", { name: "Date de l’union" });
  await unionDate
    .getByRole("combobox", { name: "Précision" })
    .selectOption("year");
  await unionDate.getByRole("textbox", { name: "Année" }).fill("1955");
  await page.getByRole("button", { name: "Ajouter une union" }).click();
  await expect(
    visibleText(page, "L’une de ces personnes est le parent de l’autre"),
  ).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Personne" })).toHaveValue(
    `Paul ${lastName}`,
  );

  // With someone new, it is saved with its date.
  await page.getByRole("radio", { name: "Une nouvelle fiche" }).check();
  await page.getByRole("textbox", { name: "Prénom" }).fill("André");
  await page.getByRole("textbox", { name: "Nom", exact: true }).fill(lastName);
  await page.getByRole("button", { name: "Ajouter une union" }).click();
  await expect(page).toHaveURL(jeanneUrl);
  await expect(family).toContainText("Union : 1955");
  const andreUrl = await personUrl(page, `André ${lastName}`);

  // Edit the union's date.
  await family
    .getByRole("link", { name: `Modifier l’union avec André ${lastName}` })
    .click();
  await page.getByRole("textbox", { name: "Année" }).fill("1956");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(jeanneUrl);
  await expect(family).toContainText("Union : 1956");

  // A viewer sees the family, without any button, and cannot add a link.
  const viewerContext = await browser.newContext();
  const viewerPage = await viewerContext.newPage();
  await signIn(viewerPage, TEST_ACCOUNTS.viewer);
  await viewerPage.goto(jeanneUrl);
  const viewerFamily = viewerPage.getByRole("region", { name: "Famille" });
  await expect(viewerFamily).toContainText(`Pierre ${lastName}`);
  await expect(
    viewerFamily.getByRole("link", { name: /^Ajouter/ }),
  ).toHaveCount(0);
  await expect(viewerFamily.getByRole("button")).toHaveCount(0);
  await viewerPage.goto(`${jeanneUrl}/relationships/new?type=parent`);
  await expect(viewerPage).toHaveURL("/forbidden");
  await viewerContext.close();

  // Remove a link: both records stay.
  await family
    .getByRole("button", { name: `Retirer le lien avec Paul ${lastName}` })
    .click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("seul ce lien familial est retiré");
  await dialog.getByRole("button", { name: "Retirer" }).click();
  await expect(family).not.toContainText(`Paul ${lastName}`);
  await expect(family).toContainText("Aucun enfant renseigné.");
  await page.goto(paulUrl);
  await expect(
    page.getByRole("heading", { name: `Paul ${lastName}` }),
  ).toBeVisible();

  // Clean up: delete the five records (their links go with them).
  for (const url of [jeanneUrl, pierreUrl, paulUrl, lucUrl, andreUrl]) {
    await page.goto(url);
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Supprimer" })
      .click();
    await expect(page).toHaveURL("/people");
  }
});
