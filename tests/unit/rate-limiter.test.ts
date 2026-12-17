import { describe, expect, it } from "vitest";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";

describe("MemoryRateLimiter", () => {
  it("allows requests up to the limit and blocks excess requests", () => {
    const limiter = new MemoryRateLimiter(60_000, 3);
    const t0 = 1_000_000;

    expect(limiter.check("ip-1", t0).allowed).toBe(true);
    expect(limiter.check("ip-1", t0 + 1000).allowed).toBe(true);
    expect(limiter.check("ip-1", t0 + 2000).allowed).toBe(true);

    const blocked = limiter.check("ip-1", t0 + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different client remains allowed
    expect(limiter.check("ip-2", t0 + 3000).allowed).toBe(true);

    // Window expires cleanly
    expect(limiter.check("ip-1", t0 + 61_000).allowed).toBe(true);
  });
});
