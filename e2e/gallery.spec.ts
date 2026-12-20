import { execFileSync } from "node:child_process";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { visibleText } from "./locators";
import { signIn, TEST_ACCOUNTS } from "./test-account";

// 49 photos in a place of their own (gallery-data.mts), named after a
// unique suffix: the test does not depend on what the database holds.
//   "Vacances …": vers 1950 (1948–1952), Jeanne
//   "Noces …": 1958, Jeanne and Pierre
//   "Sans date …": no date, Jeanne
//   46 others: 1970, nobody
const suffix = String(Date.now());
const lastName = `Galerie${suffix}`;
const titles = {
  circa: `Vacances ${suffix}`,
  wedding: `Noces ${suffix}`,
  undated: `Sans date ${suffix}`,
};

function runGalleryData(args: string[]): string {
  const tsx = path.join("node_modules", "tsx", "dist", "cli.mjs");
  return execFileSync(
    process.execPath,
    [tsx, "--conditions=react-server", "e2e/gallery-data.mts", ...args],
    { encoding: "utf8" },
  );
}

let placeId: number;
let jeanneId: number;

test.beforeAll(() => {
  const output = runGalleryData(["seed", suffix, TEST_ACCOUNTS.admin.email]);
  ({ placeId, jeanneId } = JSON.parse(output.trim().split("\n").at(-1)!));
});

test.afterAll(() => {
  runGalleryData(["remove", suffix]);
});

/** The test's photos shown in the grid (their alt text holds the suffix). */
function photos(page: Page) {
  return page.getByRole("main").getByRole("img", { name: new RegExp(suffix) });
}

async function addPerson(page: Page, firstName: string) {
  await page
    .getByRole("combobox", { name: "Personne" })
    .fill(`${firstName} ${lastName}`);
  await page.getByRole("button", { name: "Ajouter" }).click();
}

test("gallery: pages, filters and viewer", async ({ page }) => {
  // The dev server compiles the gallery and the photo page on first visit.
  test.setTimeout(90_000);
  await signIn(page, TEST_ACCOUNTS.viewer);

  // "Voir les photos", from a person and from a place.
  await page.goto(`/people/${jeanneId}`);
  await page.getByRole("link", { name: "Voir les photos" }).click();
  await expect(page).toHaveURL(`/gallery?person=${jeanneId}`);
  await expect(visibleText(page, "3 photos trouvées")).toBeVisible();

  // 48 photos per page: the 49th, undated, is on page 2 (date order).
  await page.goto(`/places/${placeId}`);
  await page.getByRole("link", { name: "Voir les photos" }).click();
  await expect(page).toHaveURL(`/gallery?place=${placeId}`);
  await expect(visibleText(page, "49 photos trouvées")).toBeVisible();
  await expect(photos(page)).toHaveCount(48);
  await expect(visibleText(page, "Page 1 sur 2")).toBeVisible();
  await page.getByRole("link", { name: "Suivante" }).click();
  await expect(page).toHaveURL(`/gallery?place=${placeId}&page=2`);
  await expect(photos(page)).toHaveCount(1);
  await expect(
    page.getByRole("img", { name: titles.undated, exact: true }),
  ).toBeVisible();

  // One person: her photos. A change of filter goes back to page 1.
  await addPerson(page, "Jeanne");
  await expect(visibleText(page, "3 photos trouvées")).toBeVisible();
  await expect(page).not.toHaveURL(/page=/);
  await expect(photos(page)).toHaveCount(3);

  // Two people: only the photos where they are together.
  await addPerson(page, "Pierre");
  await expect(visibleText(page, "1 photo trouvée")).toBeVisible();
  await expect(photos(page)).toHaveCount(1);
  await expect(
    page.getByRole("img", { name: titles.wedding, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: `Retirer Pierre ${lastName} du filtre` })
    .click();
  await expect(visibleText(page, "3 photos trouvées")).toBeVisible();

  // Decades: "vers 1950" (1948–1952) is in the 1940s and in the 1950s.
  const decade = page.getByRole("combobox", { name: "Décennie" });
  await decade.selectOption({ label: "Années 1940" });
  await expect(visibleText(page, "1 photo trouvée")).toBeVisible();
  await expect(
    page.getByRole("img", { name: titles.circa, exact: true }),
  ).toBeVisible();
  await decade.selectOption({ label: "Années 1950" });
  await expect(visibleText(page, "2 photos trouvées")).toBeVisible();
  await decade.selectOption({ label: "Sans date" });
  await expect(visibleText(page, "1 photo trouvée")).toBeVisible();
  await expect(
    page.getByRole("img", { name: titles.undated, exact: true }),
  ).toBeVisible();
  await decade.selectOption({ label: "Toutes" });
  await expect(visibleText(page, "3 photos trouvées")).toBeVisible();

  // The viewer: a click opens it on the photo, the arrows browse the page.
  await page.getByRole("link", { name: titles.circa, exact: true }).click();
  const viewer = page.getByRole("dialog", { name: "Visionneuse" });
  await expect(viewer).toBeVisible();
  const slide = (name: string) => viewer.getByRole("group", { name });
  await expect(
    slide("1 sur 3").getByText(`Avec Jeanne ${lastName}`, { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(
    slide("2 sur 3").getByText(`Avec Jeanne ${lastName} et Pierre ${lastName}`),
  ).toBeVisible();
  await viewer.getByRole("button", { name: "Photo suivante" }).click();
  await expect(slide("3 sur 3").getByText(titles.undated)).toBeVisible();

  // "Ouvrir la fiche" leads to the photo's page, viewer closed.
  await slide("3 sur 3").getByRole("link", { name: "Ouvrir la fiche" }).click();
  await expect(page).toHaveURL(/\/photos\/\d+$/);
  await expect(
    page.getByRole("heading", { name: titles.undated }),
  ).toBeVisible();
  await expect(viewer).toHaveCount(0);
});
