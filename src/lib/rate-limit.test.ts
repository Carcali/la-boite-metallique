import { describe, expect, it } from "vitest";

import { createRateLimiter } from "./rate-limit";

function setup() {
  let time = 0;
  const limiter = createRateLimiter({
    maxFailures: 3,
    windowMs: 60_000,
    now: () => time,
  });
  return {
    limiter,
    advance(ms: number) {
      time += ms;
    },
  };
}

describe("createRateLimiter", () => {
  it("allows attempts below the limit", () => {
    const { limiter } = setup();
    limiter.recordFailure("a");
    limiter.recordFailure("a");
    expect(limiter.retryAfter("a")).toBe(0);
  });

  it("blocks a key once the limit is reached", () => {
    const { limiter, advance } = setup();
    limiter.recordFailure("a");
    advance(10_000);
    limiter.recordFailure("a");
    limiter.recordFailure("a");
    expect(limiter.retryAfter("a")).toBe(50_000);
  });

  it("allows again once failures leave the window", () => {
    const { limiter, advance } = setup();
    for (let i = 0; i < 3; i++) limiter.recordFailure("a");
    advance(60_001);
    expect(limiter.retryAfter("a")).toBe(0);
  });

  it("keeps keys independent", () => {
    const { limiter } = setup();
    for (let i = 0; i < 3; i++) limiter.recordFailure("a");
    expect(limiter.retryAfter("b")).toBe(0);
  });

  it("forgets failures on reset", () => {
    const { limiter } = setup();
    for (let i = 0; i < 3; i++) limiter.recordFailure("a");
    limiter.reset("a");
    expect(limiter.retryAfter("a")).toBe(0);
  });
});
