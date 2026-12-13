// In-memory limiter for repeated failures (e.g. wrong passwords), using a
// sliding window: a key is blocked once it reaches `maxFailures` within the
// last `windowMs` milliseconds. Memory is per server process, which is enough
// for a single server; counters reset when the server restarts.

type RateLimiterOptions = {
  maxFailures: number;
  windowMs: number;
  /** Injectable clock, for tests. */
  now?: () => number;
};

export type RateLimiter = {
  /** Milliseconds to wait before the next attempt, or 0 when allowed. */
  retryAfter(key: string): number;
  recordFailure(key: string): void;
  reset(key: string): void;
};

export function createRateLimiter({
  maxFailures,
  windowMs,
  now = Date.now,
}: RateLimiterOptions): RateLimiter {
  const failures = new Map<string, number[]>();

  function recentFailures(key: string): number[] {
    const threshold = now() - windowMs;
    const recent = (failures.get(key) ?? []).filter((time) => time > threshold);
    if (recent.length > 0) {
      failures.set(key, recent);
    } else {
      failures.delete(key);
    }
    return recent;
  }

  return {
    retryAfter(key) {
      const recent = recentFailures(key);
      if (recent.length < maxFailures) return 0;
      // Allowed again when the oldest counted failure leaves the window.
      const oldest = recent[recent.length - maxFailures];
      return oldest + windowMs - now();
    },
    recordFailure(key) {
      failures.set(key, [...recentFailures(key), now()]);
    },
    reset(key) {
      failures.delete(key);
    },
  };
}
