import { expect, test } from "vitest";
import { createRateLimiter } from "./rate-limit";

test("counts per network, names the wait, and starts again after the window", () => {
  let now = 0;
  const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => now });
  expect([limiter.take("a"), limiter.take("a"), limiter.take("a"), limiter.take("b")]).toEqual([0, 0, 60, 0]);
  now = 59_500;
  expect(limiter.take("a")).toBe(1);
  now = 60_000;
  expect(limiter.take("a")).toBe(0);
});

test("remembers a fixed number of networks, dropping the quietest and keeping a busy one limited", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, maxNetworks: 100, now: () => 0 });
  limiter.take("busy");
  for (let index = 0; index < 5_000; index += 1) {
    limiter.take(`other-${index}`);
    expect(limiter.take("busy")).toBe(60);
  }
  expect(limiter.size).toBe(100);
});
