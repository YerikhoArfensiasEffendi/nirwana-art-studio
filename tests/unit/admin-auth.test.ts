import { describe, expect, it } from "vitest";
import {
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken
} from "@/infrastructure/security/admin-auth";

const TEST_SECRET = "test-secret-signing-key-minimum-32-characters-long";

describe("admin-auth session & credentials", () => {
  it("verifies valid credentials and rejects wrong username or password", () => {
    const expected = { username: "admin", password: "strong-password-123" };
    expect(verifyAdminCredentials("admin", "strong-password-123", expected)).toBe(true);
    expect(verifyAdminCredentials(" admin ", "strong-password-123", expected)).toBe(true);
    expect(verifyAdminCredentials("admin", "wrong-password", expected)).toBe(false);
    expect(verifyAdminCredentials("other", "strong-password-123", expected)).toBe(false);
  });

  it("signs and verifies a valid admin session token", () => {
    const now = 1_750_000_000_000;
    const token = createAdminSessionToken("admin", TEST_SECRET, now);
    const session = verifyAdminSessionToken(token, TEST_SECRET, now + 1000);

    expect(session).not.toBeNull();
    expect(session?.username).toBe("admin");
    expect(session?.role).toBe("admin");
  });

  it("rejects tampered tokens or tokens signed with wrong secret", () => {
    const now = 1_750_000_000_000;
    const token = createAdminSessionToken("admin", TEST_SECRET, now);
    const [payload] = token.split(".");
    const tampered = `${payload}.invalid-signature`;

    expect(verifyAdminSessionToken(tampered, TEST_SECRET, now + 1000)).toBeNull();
    expect(verifyAdminSessionToken(token, "wrong-secret-key-1234567890", now + 1000)).toBeNull();
    expect(verifyAdminSessionToken("", TEST_SECRET, now)).toBeNull();
  });

  it("rejects expired session tokens", () => {
    const now = 1_750_000_000_000;
    const token = createAdminSessionToken("admin", TEST_SECRET, now);
    const afterExpiry = now + (ADMIN_SESSION_TTL_SECONDS + 5) * 1000;

    expect(verifyAdminSessionToken(token, TEST_SECRET, afterExpiry)).toBeNull();
  });
});
