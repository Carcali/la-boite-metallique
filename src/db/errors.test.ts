import { describe, expect, it } from "vitest";

import { isForeignKeyViolation, isUniqueViolation } from "./errors";

function postgresError(code: string) {
  return Object.assign(new Error("database error"), { code });
}

describe("isForeignKeyViolation", () => {
  it("finds the code on the driver's error", () => {
    expect(isForeignKeyViolation(postgresError("23503"))).toBe(true);
  });

  it("finds the code behind Drizzle's wrapper", () => {
    const wrapped = new Error("Failed query", {
      cause: postgresError("23503"),
    });
    expect(isForeignKeyViolation(wrapped)).toBe(true);
  });

  it("ignores other errors", () => {
    expect(isForeignKeyViolation(postgresError("23505"))).toBe(false);
    expect(isForeignKeyViolation(new Error("boom"))).toBe(false);
    expect(isForeignKeyViolation("23503")).toBe(false);
  });
});

describe("isUniqueViolation", () => {
  it("recognises a duplicate row", () => {
    expect(isUniqueViolation(postgresError("23505"))).toBe(true);
    expect(isUniqueViolation(postgresError("23503"))).toBe(false);
  });
});
