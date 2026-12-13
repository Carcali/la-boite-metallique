import { describe, expect, it } from "vitest";

import { loginSchema } from "./validation";

describe("loginSchema", () => {
  it("accepts valid credentials and normalizes the email", () => {
    const result = loginSchema.safeParse({
      email: "  Julien@Example.FR ",
      password: "secret",
    });
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("julien@example.fr");
  });

  it("asks for an email when it is empty", () => {
    const result = loginSchema.safeParse({ email: " ", password: "secret" });
    expect(result.error?.issues[0]?.message).toBe(
      "Saisissez votre adresse e-mail.",
    );
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({
      email: "julien",
      password: "secret",
    });
    expect(result.error?.issues[0]?.message).toBe(
      "Saisissez une adresse e-mail valide.",
    );
  });

  it("asks for a password when it is empty", () => {
    const result = loginSchema.safeParse({
      email: "julien@example.fr",
      password: "",
    });
    expect(result.error?.issues[0]?.message).toBe(
      "Saisissez votre mot de passe.",
    );
  });
});
