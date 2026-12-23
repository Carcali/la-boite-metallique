import { expect, test } from "@playwright/test";

import { submitLogin, TEST_ACCOUNTS } from "./test-account";

const TEST_ACCOUNT = TEST_ACCOUNTS.viewer;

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
    await submitLogin(page, TEST_ACCOUNT.email, "not-the-password");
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

  test("the right password works after wrong ones", async ({ page }) => {
    const wrongCredentials = page
      .getByRole("alert")
      .filter({ hasText: "Adresse e-mail ou mot de passe incorrect." });
    await submitLogin(page, TEST_ACCOUNT.email, "not-the-password");
    await expect(wrongCredentials).toBeVisible();
    await page.getByLabel("Mot de passe").fill("still-not-the-password");
    await page.getByRole("button", { name: "Se connecter" }).click();
    // Wait for the second answer: the password field is emptied again.
    await expect(page.getByLabel("Mot de passe")).toHaveValue("");
    await expect(wrongCredentials).toBeVisible();

    // The password typed again must be sent, not emptied by a late form reset.
    await page.getByLabel("Mot de passe").fill(TEST_ACCOUNT.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  test("signing in and out", async ({ page }) => {
    await submitLogin(page, TEST_ACCOUNT.email, TEST_ACCOUNT.password);
    await expect(page).toHaveURL("/dashboard");
    await expect(
      page.getByRole("heading", { name: "Bonjour Testeur" }),
    ).toBeVisible();
    await expect(page.getByText(TEST_ACCOUNT.name)).toBeVisible();

    // "Se déconnecter" is in the account menu, opened by the name's button.
    await page.getByRole("button", { name: TEST_ACCOUNT.name }).click();
    await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL("/login");

    // The session is gone: the dashboard is protected again.
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/login");
  });
});
