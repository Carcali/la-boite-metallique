import { expect, test } from "@playwright/test";

import { visibleText } from "./locators";
import { signIn, TEST_ACCOUNTS } from "./test-account";

test.describe("people", () => {
  test("a viewer can browse but not edit", async ({ page }) => {
    await signIn(page, TEST_ACCOUNTS.viewer);

    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Personnes" })
      .click();
    await expect(page).toHaveURL("/people");
    await expect(
      page.getByRole("heading", { name: "Personnes" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Ajouter une personne" }),
    ).toHaveCount(0);

    // Hiding the button is not a protection: the page checks the role too.
    await page.goto("/people/new");
    await expect(page).toHaveURL("/forbidden");
  });

  test("an editor adds, edits and deletes a person", async ({ page }) => {
    // Unique names, so the test does not depend on what the database holds.
    const suffix = Date.now();
    const lastName = `Testeur${suffix}`;
    const placeName = `Village de test ${suffix}`;
    await signIn(page, TEST_ACCOUNTS.admin);

    // Add: born in the 1930s, in a place that does not exist yet.
    await page.goto("/people");
    await page
      .getByRole("link", { name: "Ajouter une personne" })
      .first()
      .click();
    await expect(page).toHaveURL("/people/new");
    await page.getByRole("textbox", { name: "Prénom" }).fill("Jeanne");
    await page
      .getByRole("textbox", { name: "Nom", exact: true })
      .fill(lastName);
    await page
      .getByRole("textbox", { name: "Nom de naissance" })
      .fill("Dupont");
    await page.getByRole("radio", { name: "Femme" }).check();

    const birth = page.getByRole("group", { name: "Naissance" });
    await birth
      .getByRole("combobox", { name: "Précision" })
      .selectOption("decade");
    await birth
      .getByRole("combobox", { name: "Décennie" })
      .selectOption("1930");
    await birth.getByRole("combobox", { name: "Lieu" }).fill(placeName);
    // The field says that the place will be created.
    await expect(birth).toContainText(
      `« ${placeName} » n’est pas encore un lieu connu`,
    );

    await page.getByRole("button", { name: "Ajouter la personne" }).click();
    await expect(page).toHaveURL(/\/people\/\d+$/);
    const personUrl = page.url();
    await expect(
      page.getByRole("heading", { name: `Jeanne ${lastName}` }),
    ).toBeVisible();
    await expect(visibleText(page, "née Dupont")).toBeVisible();
    await expect(visibleText(page, "années 1930 à")).toBeVisible();
    // Name, first name and birth date: 60 %.
    await expect(visibleText(page, "60 %")).toBeVisible();

    // Edit: a death before the birth is refused, and what was typed is kept.
    await page.getByRole("link", { name: "Modifier" }).click();
    await expect(page.getByRole("textbox", { name: "Prénom" })).toHaveValue(
      "Jeanne",
    );
    await expect(birth.getByRole("combobox", { name: "Lieu" })).toHaveValue(
      placeName,
    );
    const death = page.getByRole("group", { name: "Décès" });
    await death
      .getByRole("combobox", { name: "Précision" })
      .selectOption("year");
    await death.getByRole("textbox", { name: "Année" }).fill("1920");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(
      visibleText(page, "Le décès ne peut pas précéder la naissance."),
    ).toBeVisible();
    await expect(death.getByRole("textbox", { name: "Année" })).toHaveValue(
      "1920",
    );

    await death.getByRole("textbox", { name: "Année" }).fill("2001");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(personUrl);
    await expect(visibleText(page, "2001")).toBeVisible();

    // The new place exists, with a link from the person's page.
    await page.getByRole("link", { name: placeName }).click();
    await expect(page.getByRole("heading", { name: placeName })).toBeVisible();
    await expect(visibleText(page, "1 naissance")).toBeVisible();
    const placeUrl = page.url();

    // Delete the person, after confirmation.
    await page.goto(personUrl);
    await page.getByRole("button", { name: "Supprimer" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText(
      `Supprimer la fiche de Jeanne ${lastName} ?`,
    );
    await dialog.getByRole("button", { name: "Supprimer" }).click();
    await expect(page).toHaveURL("/people");

    await page.goto(personUrl);
    await expect(
      page.getByRole("heading", { name: "Fiche introuvable" }),
    ).toBeVisible();

    // The place is no longer used: delete it too, to leave the database clean.
    await page.goto(placeUrl);
    await page.getByRole("button", { name: "Supprimer" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Supprimer" })
      .click();
    await expect(page).toHaveURL("/places");
  });
});
