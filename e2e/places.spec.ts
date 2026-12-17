import { expect, test } from "@playwright/test";

import { visibleText } from "./locators";
import { signIn, TEST_ACCOUNTS } from "./test-account";

test.describe("places", () => {
  test("a viewer can browse but not edit", async ({ page }) => {
    await signIn(page, TEST_ACCOUNTS.viewer);

    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Lieux" })
      .click();
    await expect(page).toHaveURL("/places");
    await expect(page.getByRole("heading", { name: "Lieux" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Ajouter un lieu" }),
    ).toHaveCount(0);

    // Hiding the button is not a protection: the page checks the role too.
    await page.goto("/places/new");
    await expect(page).toHaveURL("/forbidden");
  });

  test("an editor adds, finds, edits and deletes a place", async ({ page }) => {
    // Unique name, so the test does not depend on what the database holds.
    const name = `Lieu de test ${Date.now()}`;
    await signIn(page, TEST_ACCOUNTS.admin);

    // Add, with validation errors first.
    await page.goto("/places");
    await page.getByRole("link", { name: "Ajouter un lieu" }).first().click();
    await expect(page).toHaveURL("/places/new");
    await page.getByRole("textbox", { name: "Latitude" }).fill("45,764");
    await page.getByRole("button", { name: "Ajouter le lieu" }).click();
    await expect(visibleText(page, "Saisissez le nom du lieu.")).toBeVisible();
    // Both errors come one after the other: the name first, then the pair.
    await page.getByRole("textbox", { name: "Nom" }).fill(name);
    await page.getByRole("button", { name: "Ajouter le lieu" }).click();
    await expect(
      visibleText(page, "Saisissez aussi la longitude, ou videz la latitude."),
    ).toBeVisible();
    // What was typed is kept.
    await expect(page.getByRole("textbox", { name: "Latitude" })).toHaveValue(
      "45,764",
    );

    await page.getByRole("textbox", { name: "Longitude" }).fill("4,836");
    await page.getByRole("textbox", { name: "Ville" }).fill("Lyon");
    await page.getByRole("button", { name: "Ajouter le lieu" }).click();
    await expect(page).toHaveURL(/\/places\/\d+$/);
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(visibleText(page, "45,764 ; 4,836")).toBeVisible();
    const placeUrl = page.url();

    // Find it with the search box: the URL keeps the search.
    await page.goto("/places");
    await page
      .getByRole("searchbox", { name: "Rechercher un lieu" })
      .fill(name);
    await expect(page).toHaveURL(/[?&]q=/);
    await expect(page.getByRole("link", { name })).toBeVisible();
    await expect(page.getByRole("table").getByRole("row")).toHaveCount(2);

    // Edit.
    await page.goto(placeUrl);
    await page.getByRole("link", { name: "Modifier" }).click();
    await expect(page.getByRole("textbox", { name: "Ville" })).toHaveValue(
      "Lyon",
    );
    await page.getByRole("textbox", { name: "Ville" }).fill("Villeurbanne");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(placeUrl);
    await expect(visibleText(page, "Villeurbanne")).toBeVisible();

    // Delete, after confirmation.
    await page.getByRole("button", { name: "Supprimer" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText(`Supprimer « ${name} » ?`);
    await dialog.getByRole("button", { name: "Supprimer" }).click();
    await expect(page).toHaveURL("/places");

    await page.goto(placeUrl);
    await expect(
      page.getByRole("heading", { name: "Lieu introuvable" }),
    ).toBeVisible();
  });
});
