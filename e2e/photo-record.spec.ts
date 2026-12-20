import { expect, test, type Page } from "@playwright/test";

import { FIXTURES, fixturePath } from "./fixtures";
import { visibleText } from "./locators";
import { signIn, TEST_ACCOUNTS } from "./test-account";

/** True once the image has really been downloaded (signed URL accepted). */
async function isLoaded(page: Page, name: string): Promise<boolean> {
  return page
    .getByRole("img", { name, exact: true })
    .evaluate(
      (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
    );
}

/** Adds someone created on the spot, from the photo's page. */
async function addNewPerson(
  page: Page,
  person: { firstName: string; lastName: string; sex: string },
  details: { position: string; certainty: string },
) {
  await page.getByRole("link", { name: "Ajouter une personne" }).click();
  await page.getByRole("radio", { name: "Une nouvelle fiche" }).check();
  await page.getByRole("textbox", { name: "Prénom" }).fill(person.firstName);
  await page
    .getByRole("textbox", { name: "Nom", exact: true })
    .fill(person.lastName);
  await page.getByRole("radio", { name: person.sex }).check();
  await page
    .getByRole("textbox", { name: "Position sur la photo" })
    .fill(details.position);
  await page.getByRole("radio", { name: details.certainty }).check();
  await page.getByRole("button", { name: "Ajouter à la photo" }).click();
}

test("photo record: edit, back scan, people, portrait, delete", async ({
  page,
  browser,
}) => {
  // A long journey on a dev server that compiles each page on first visit,
  // and makes thumbnails twice.
  test.setTimeout(150_000);
  // Unique names, so the test does not depend on what the database holds.
  const suffix = Date.now();
  const lastName = `Photo${suffix}`;
  const title = `Mariage ${suffix}`;
  const placeName = `Église de test ${suffix}`;
  const people = page.getByRole("region", { name: "Personnes sur la photo" });
  await signIn(page, TEST_ACCOUNTS.admin);

  // Import the scan, then open its page from the import list.
  await page.goto("/gallery");
  await page.getByRole("link", { name: "Importer des scans" }).first().click();
  await page
    .getByLabel("Scans à importer")
    .setInputFiles(fixturePath(FIXTURES.record));
  const imported = page
    .getByRole("list", { name: "Fichiers importés" })
    .getByRole("link", { name: FIXTURES.record });
  await expect(imported).toBeVisible({ timeout: 30_000 });
  await imported.click();
  await expect(page).toHaveURL(/\/photos\/\d+$/);
  const photoUrl = new URL(page.url()).pathname;
  await expect(
    page.getByRole("heading", { name: FIXTURES.record }),
  ).toBeVisible();
  await expect(
    visibleText(
      page,
      "Il manque : titre, date, lieu, au moins une personne, légende.",
    ),
  ).toBeVisible();
  await expect.poll(() => isLoaded(page, FIXTURES.record)).toBe(true);

  // Edit: title, year, a new place and a caption.
  await page.getByRole("link", { name: "Modifier", exact: true }).click();
  await expect(page).toHaveURL(`${photoUrl}/edit`);
  await page.getByRole("textbox", { name: "Titre" }).fill(title);
  const date = page.getByRole("group", { name: "Date" });
  await date.getByRole("combobox", { name: "Précision" }).selectOption("year");
  await date.getByRole("textbox", { name: "Année" }).fill("1958");
  await page.getByRole("combobox", { name: "Lieu" }).fill(placeName);
  await page
    .getByRole("textbox", { name: "Légende" })
    .fill("Devant l’église, à la sortie de la messe.");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(photoUrl);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("link", { name: placeName })).toBeVisible();
  await expect(visibleText(page, "1958")).toBeVisible();
  // Title, date, place and caption: 75 %.
  await expect(visibleText(page, "75 %")).toBeVisible();

  // The back, with handwritten notes: a second tab.
  await page
    .getByLabel("Scan du verso")
    .setInputFiles(fixturePath(FIXTURES.recordBack));
  await expect(
    page.getByRole("status").filter({ hasText: "Verso enregistré." }),
  ).toBeVisible({ timeout: 30_000 });
  await page.getByRole("tab", { name: "Verso" }).click();
  await expect.poll(() => isLoaded(page, `${title} (verso)`)).toBe(true);

  // Two people, created on the spot.
  await addNewPerson(
    page,
    { firstName: "Jeanne", lastName, sex: "Femme" },
    { position: "au centre, en robe blanche", certainty: "Certaine" },
  );
  await expect(page).toHaveURL(photoUrl);
  await expect(people).toContainText(`Jeanne ${lastName}`);
  await expect(people).toContainText(
    "au centre, en robe blanche · Certitude : certaine",
  );
  // Someone is identified: 100 %.
  await expect(visibleText(page, "100 %")).toBeVisible();
  await addNewPerson(
    page,
    { firstName: "Pierre", lastName, sex: "Homme" },
    { position: "à gauche", certainty: "Probable" },
  );
  await expect(people).toContainText(`Pierre ${lastName}`);
  const jeanneUrl = await people
    .getByRole("link", { name: `Jeanne ${lastName}`, exact: true })
    .getAttribute("href");
  const pierreUrl = await people
    .getByRole("link", { name: `Pierre ${lastName}`, exact: true })
    .getAttribute("href");

  // The same person twice is refused.
  await page.getByRole("link", { name: "Ajouter une personne" }).click();
  await page
    .getByRole("combobox", { name: "Personne" })
    .fill(`Jeanne ${lastName}`);
  await page.getByRole("button", { name: "Ajouter à la photo" }).click();
  await expect(
    visibleText(page, "Cette personne est déjà identifiée sur la photo."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Annuler" }).click();

  // Edit, then remove Pierre: his record stays.
  await people
    .getByRole("link", {
      name: `Modifier l’identification de Pierre ${lastName}`,
    })
    .click();
  await page
    .getByRole("textbox", { name: "Position sur la photo" })
    .fill("à droite");
  await page.getByRole("radio", { name: "À confirmer" }).check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(photoUrl);
  await expect(people).toContainText("à droite · Certitude : à confirmer");
  await people
    .getByRole("button", { name: `Retirer Pierre ${lastName} de la photo` })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Retirer" })
    .click();
  await expect(people).not.toContainText(`Pierre ${lastName}`);

  // Jeanne's page lists the photo; it becomes her portrait.
  await page.goto(jeanneUrl!);
  const photos = page.getByRole("region", { name: "Photos", exact: true });
  await expect(photos.getByRole("img", { name: title })).toBeVisible();
  await photos
    .getByRole("button", { name: `Choisir « ${title} » comme portrait` })
    .click();
  await expect(
    page.getByRole("img", { name: `Portrait de Jeanne ${lastName}` }),
  ).toBeVisible();
  await expect(photos).toContainText("Portrait");

  // A viewer sees the photo, without any way to change it.
  const viewerContext = await browser.newContext();
  const viewerPage = await viewerContext.newPage();
  await signIn(viewerPage, TEST_ACCOUNTS.viewer);
  await viewerPage.goto(photoUrl);
  await expect(viewerPage.getByRole("heading", { name: title })).toBeVisible();
  await expect(
    viewerPage
      .getByRole("region", { name: "Personnes sur la photo" })
      .getByRole("link", { name: `Jeanne ${lastName}`, exact: true }),
  ).toBeVisible();
  for (const name of [
    "Modifier",
    "Ajouter une personne",
    "Supprimer",
    "Ajouter le verso",
    "Remplacer le verso",
  ]) {
    await expect(viewerPage.getByRole("link", { name })).toHaveCount(0);
    await expect(viewerPage.getByRole("button", { name })).toHaveCount(0);
  }
  await viewerPage.goto(`${photoUrl}/edit`);
  await expect(viewerPage).toHaveURL("/forbidden");
  await viewerContext.close();

  // Delete the photo: the dialog says what goes with it.
  await page.goto(photoUrl);
  await page.getByRole("button", { name: "Supprimer" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(
    "La personne identifiée sera retirée de la photo ; sa fiche est conservée.",
  );
  await expect(dialog).toContainText(
    `La fiche de Jeanne ${lastName} perd son portrait.`,
  );
  await dialog.getByRole("button", { name: "Supprimer" }).click();
  await expect(page).toHaveURL("/gallery");
  await page.goto(photoUrl);
  await expect(
    page.getByRole("heading", { name: "Photo introuvable" }),
  ).toBeVisible();

  // Jeanne lost her photo and her portrait: her score says so.
  await page.goto(jeanneUrl!);
  await expect(
    visibleText(
      page,
      "Il manque : date de naissance, au moins une photo, portrait.",
    ),
  ).toBeVisible();

  // Leave the database clean: both records, then the place.
  for (const url of [jeanneUrl!, pierreUrl!]) {
    await page.goto(url);
    await page.getByRole("button", { name: "Supprimer" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Supprimer" })
      .click();
    await expect(page).toHaveURL("/people");
  }
  await page.goto(`/places?q=${encodeURIComponent(placeName)}`);
  await page.getByRole("link", { name: placeName }).click();
  await page.getByRole("button", { name: "Supprimer" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Supprimer" })
    .click();
  await expect(page).toHaveURL("/places");
});
