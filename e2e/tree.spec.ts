import { expect, test, type Page } from "@playwright/test";

import { visibleText } from "./locators";
import { signIn, TEST_ACCOUNTS } from "./test-account";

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

/** The id of a relative, read from the link in the "Famille" section. */
async function personUrl(page: Page, name: string): Promise<string> {
  const href = await page
    .getByRole("region", { name: "Famille" })
    .getByRole("link", { name, exact: true })
    .first()
    .getAttribute("href");
  expect(href).toMatch(/^\/people\/\d+$/);
  return href!;
}

/** The person the tree is centred on: their name and the link to their page. */
async function expectCentredOn(page: Page, name: string, url: string) {
  const current = visibleText(page, "Arbre centré sur").locator("..");
  await expect(current).toContainText(name);
  await expect(
    current.getByRole("link", { name: "Voir la fiche" }),
  ).toHaveAttribute("href", url);
  await expect(page).toHaveURL(`/tree?person=${url.split("/").pop()}`);
}

test("family tree: open, centre on a card, search, viewer", async ({
  page,
  browser,
}) => {
  // Three records and several pages compiled on first visit (see
  // relationships.spec.ts).
  test.setTimeout(90_000);
  const lastName = `Arbre${Date.now()}`;
  await signIn(page, TEST_ACCOUNTS.admin);

  // A small family: Pierre, his daughter Jeanne, her son Paul.
  await page.goto("/people/new");
  await page.getByRole("textbox", { name: "Prénom" }).fill("Jeanne");
  await page.getByRole("textbox", { name: "Nom", exact: true }).fill(lastName);
  await page.getByRole("button", { name: "Ajouter la personne" }).click();
  await expect(page).toHaveURL(/\/people\/\d+$/);
  const jeanneUrl = new URL(page.url()).pathname;
  await addNewRelative(page, "Ajouter un parent", "Pierre", lastName);
  await expect(page).toHaveURL(jeanneUrl);
  await addNewRelative(page, "Ajouter un enfant", "Paul", lastName);
  await expect(page).toHaveURL(jeanneUrl);
  const pierreUrl = await personUrl(page, `Pierre ${lastName}`);
  const paulUrl = await personUrl(page, `Paul ${lastName}`);

  // From her page, the tree opens centred on her.
  await page.getByRole("link", { name: "Voir dans l’arbre" }).click();
  await expectCentredOn(page, `Jeanne ${lastName}`, jeanneUrl);
  for (const firstName of ["Pierre", "Jeanne", "Paul"]) {
    await expect(
      page.getByRole("button", {
        name: `Centrer l’arbre sur ${firstName} ${lastName}`,
      }),
    ).toBeVisible();
  }

  // A click on a card centres the tree on that person.
  await page
    .getByRole("button", { name: `Centrer l’arbre sur Pierre ${lastName}` })
    .click();
  await expectCentredOn(page, `Pierre ${lastName}`, pierreUrl);

  // The back button returns to the previous person.
  await page.goBack();
  await expectCentredOn(page, `Jeanne ${lastName}`, jeanneUrl);

  // "Centrer sur…": an unknown name is refused, a proposed one is accepted.
  const search = page.getByRole("search");
  const field = search.getByRole("combobox", { name: "Centrer sur…" });
  await field.fill("Personne inconnue");
  await search.getByRole("button", { name: "Centrer" }).click();
  await expect(
    visibleText(page, "Choisissez une personne parmi les fiches proposées."),
  ).toBeVisible();
  await field.fill(`Paul ${lastName}`);
  await search.getByRole("button", { name: "Centrer" }).click();
  await expectCentredOn(page, `Paul ${lastName}`, paulUrl);

  // "Voir la fiche" opens the page of the centred person.
  await page.getByRole("link", { name: "Voir la fiche" }).click();
  await expect(page).toHaveURL(paulUrl);
  await expect(
    page.getByRole("heading", { name: `Paul ${lastName}` }),
  ).toBeVisible();

  // A viewer sees the tree too.
  const viewerContext = await browser.newContext();
  const viewerPage = await viewerContext.newPage();
  await signIn(viewerPage, TEST_ACCOUNTS.viewer);
  await viewerPage.goto(`/tree?person=${pierreUrl.split("/").pop()}`);
  await expectCentredOn(viewerPage, `Pierre ${lastName}`, pierreUrl);
  await expect(
    viewerPage.getByRole("button", {
      name: `Centrer l’arbre sur Paul ${lastName}`,
    }),
  ).toBeVisible();
  await viewerContext.close();

  // Clean up: delete the three records (their links go with them).
  for (const url of [jeanneUrl, pierreUrl, paulUrl]) {
    await page.goto(url);
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Supprimer" })
      .click();
    await expect(page).toHaveURL("/people");
  }
});
