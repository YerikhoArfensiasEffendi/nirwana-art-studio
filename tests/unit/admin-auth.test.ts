import { describe, expect, it } from "vitest";
import {
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  hashAdminPassword,
  revokeAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
  verifyScryptPasswordHash
} from "@/infrastructure/security/admin-auth";

const TEST_SECRET = "test-secret-signing-key-minimum-32-characters-long";

describe("admin-auth session & credentials", () => {
  it("verifies valid plaintext credentials and rejects wrong username or password", () => {
    const expected = { username: "admin", password: "strong-password-123" };
    expect(verifyAdminCredentials("admin", "strong-password-123", expected)).toBe(true);
    expect(verifyAdminCredentials(" admin ", "strong-password-123", expected)).toBe(true);
    expect(verifyAdminCredentials("admin", "wrong-password", expected)).toBe(false);
    expect(verifyAdminCredentials("other", "strong-password-123", expected)).toBe(false);
  });

  it("hashes and verifies scrypt passwords cleanly", () => {
    const hash = hashAdminPassword("SuperSecret!2026");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyScryptPasswordHash("SuperSecret!2026", hash)).toBe(true);
    expect(verifyScryptPasswordHash("WrongPassword", hash)).toBe(false);
    expect(verifyScryptPasswordHash("SuperSecret!2026", "invalid-format")).toBe(false);

    expect(
      verifyAdminCredentials("admin", "SuperSecret!2026", {
        username: "admin",
        passwordHash: hash
      })
    ).toBe(true);
    expect(
      verifyAdminCredentials("admin", "wrong", {
        username: "admin",
        passwordHash: hash
      })
    ).toBe(false);
  });

  it("signs and verifies a valid admin session token with iat and jti", () => {
    const now = 1_750_000_000_000;
    const token = createAdminSessionToken("admin", TEST_SECRET, now);
    const session = verifyAdminSessionToken(token, TEST_SECRET, now + 1000);

    expect(session).not.toBeNull();
    expect(session?.username).toBe("admin");
    expect(session?.role).toBe("admin");
    expect(session?.iat).toBe(Math.floor(now / 1000));
    expect(session?.jti.length).toBeGreaterThan(8);
  });

  it("rejects tampered, oversized, or wrong-secret tokens", () => {
    const now = 1_750_000_000_000;
    const token = createAdminSessionToken("admin", TEST_SECRET, now);
    const [payload] = token.split(".");
    const tampered = `${payload}.invalid-signature`;

    expect(verifyAdminSessionToken(tampered, TEST_SECRET, now + 1000)).toBeNull();
    expect(verifyAdminSessionToken(token, "wrong-secret-key-1234567890", now + 1000)).toBeNull();
    expect(verifyAdminSessionToken("", TEST_SECRET, now)).toBeNull();
    expect(verifyAdminSessionToken("a".repeat(2048), TEST_SECRET, now)).toBeNull();
  });

  it("rejects expired or future-issued session tokens", () => {
    const now = 1_750_000_000_000;
    const token = createAdminSessionToken("admin", TEST_SECRET, now);
    const afterExpiry = now + (ADMIN_SESSION_TTL_SECONDS + 5) * 1000;
    const farBeforeIat = now - 120 * 1000;

    expect(verifyAdminSessionToken(token, TEST_SECRET, afterExpiry)).toBeNull();
    expect(verifyAdminSessionToken(token, TEST_SECRET, farBeforeIat)).toBeNull();
  });

  it("revokes a logged-out session token so it cannot be replayed", () => {
    const now = 1_750_000_000_000;
    const token = createAdminSessionToken("admin", TEST_SECRET, now);
    expect(verifyAdminSessionToken(token, TEST_SECRET, now + 1000)).not.toBeNull();

    expect(revokeAdminSessionToken(token, TEST_SECRET, now + 2000)).toBe(true);
    expect(verifyAdminSessionToken(token, TEST_SECRET, now + 3000)).toBeNull();
  });
});
