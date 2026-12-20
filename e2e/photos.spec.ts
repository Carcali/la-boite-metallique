import { expect, test, type Page } from "@playwright/test";

import { FIXTURES, fixturePath } from "./fixtures";
import { signIn, TEST_ACCOUNTS } from "./test-account";

/** A file's row in the import list. */
function importRow(page: Page, name: string) {
  return page
    .getByRole("list", { name: "Fichiers importés" })
    .getByRole("listitem")
    .filter({ hasText: name });
}

/** True once the image has really been downloaded (signed URL accepted). */
async function isLoaded(page: Page, name: string): Promise<boolean> {
  return page
    .getByRole("img", { name })
    .first()
    .evaluate(
      (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
    );
}

test("import scans, then see them in the gallery", async ({
  page,
  browser,
}) => {
  // Thumbnails are made on the server (a PDF is rendered first).
  test.setTimeout(90_000);
  await signIn(page, TEST_ACCOUNTS.admin);

  await page.goto("/gallery");
  // .first(): with no photo yet, the empty gallery offers the button twice.
  await page.getByRole("link", { name: "Importer des scans" }).first().click();
  await expect(page).toHaveURL("/photos/import");

  // Four files at once: a JPEG and a PDF are imported; a PNG is refused by
  // the page, a text file named .jpg by the server.
  await page
    .getByLabel("Scans à importer")
    .setInputFiles(
      [FIXTURES.jpeg, FIXTURES.pdf, FIXTURES.png, FIXTURES.fakeJpeg].map(
        fixturePath,
      ),
    );
  await expect(importRow(page, FIXTURES.jpeg).first()).toContainText(
    "Importé",
    {
      timeout: 30_000,
    },
  );
  await expect(importRow(page, FIXTURES.pdf)).toContainText("Importé", {
    timeout: 30_000,
  });
  await expect(importRow(page, FIXTURES.png)).toContainText(
    "Format non accepté : JPEG ou PDF uniquement.",
  );
  await expect(importRow(page, FIXTURES.fakeJpeg)).toContainText(
    "Ce fichier n’est pas un vrai JPEG ou PDF.",
  );
  // filter(): the Next.js dev indicator is a "status" too.
  await expect(
    page.getByRole("status").filter({ hasText: "importés sur" }),
  ).toHaveText("2 importés sur 4, 2 refusés");

  // The same file name again: refused, rename it first if it is another scan.
  await page
    .getByLabel("Scans à importer")
    .setInputFiles(fixturePath(FIXTURES.jpeg));
  await expect(importRow(page, FIXTURES.jpeg).last()).toContainText(
    "Un fichier de ce nom est déjà importé : renommez-le s’il s’agit d’un autre scan.",
  );
  await expect(
    page.getByRole("status").filter({ hasText: "importés sur" }),
  ).toHaveText("2 importés sur 5, 3 refusés");

  // The gallery shows them, through signed URLs.
  await page
    .getByRole("link", { name: "Voir les photos dans la galerie" })
    .click();
  // Latest imported first: undated scans would come last in date order.
  await expect(page).toHaveURL("/gallery?sort=recent");
  for (const name of [FIXTURES.jpeg, FIXTURES.pdf]) {
    await expect(page.getByRole("img", { name }).first()).toBeVisible();
    await expect.poll(() => isLoaded(page, name)).toBe(true);
  }

  // A viewer sees the photos but cannot import.
  const viewerContext = await browser.newContext();
  const viewerPage = await viewerContext.newPage();
  await signIn(viewerPage, TEST_ACCOUNTS.viewer);
  await viewerPage.goto("/gallery?sort=recent");
  await expect(
    viewerPage.getByRole("img", { name: FIXTURES.jpeg }).first(),
  ).toBeVisible();
  await expect(
    viewerPage.getByRole("link", { name: "Importer des scans" }),
  ).toHaveCount(0);
  await viewerPage.goto("/photos/import");
  await expect(viewerPage).toHaveURL("/forbidden");
  await viewerContext.close();
});
