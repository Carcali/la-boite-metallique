import { expect, test, type Page } from "@playwright/test";

import { TEST_ACCOUNT } from "./test-account";

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

test.describe("authentication", () => {
  test("a protected page sends visitors to the login page", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/login");
    await expect(
      page.getByRole("heading", { name: "Connexion" }),
    ).toBeVisible();
  });

  test("empty fields show validation messages", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(
      page.getByText("Saisissez votre adresse e-mail."),
    ).toBeVisible();
    await expect(page.getByText("Saisissez votre mot de passe.")).toBeVisible();
  });

  test("a wrong password is refused", async ({ page }) => {
    await signIn(page, TEST_ACCOUNT.email, "not-the-password");
    // Filtered by text: Next.js adds its own empty role="alert" route announcer.
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Adresse e-mail ou mot de passe incorrect." }),
    ).toBeVisible();
    // The typed email is kept, the password is not.
    await expect(page.getByLabel("Adresse e-mail")).toHaveValue(
      TEST_ACCOUNT.email,
    );
    await expect(page.getByLabel("Mot de passe")).toHaveValue("");
  });

  test("signing in and out", async ({ page }) => {
    await signIn(page, TEST_ACCOUNT.email, TEST_ACCOUNT.password);
    await expect(page).toHaveURL("/dashboard");
    await expect(
      page.getByRole("heading", { name: "Bonjour Testeur" }),
    ).toBeVisible();
    await expect(page.getByText(TEST_ACCOUNT.name)).toBeVisible();

    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL("/login");

    // The session is gone: the dashboard is protected again.
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/login");
  });
});
