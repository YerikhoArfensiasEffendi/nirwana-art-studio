import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getEnv, isStrictProductionDeployment, isUsingDefaultAdminSecurity } from "@/config/env";
import {
  normalizeAdminRole,
  type AdminRole
} from "@/modules/admin-users/domain/admin-user";

export const ADMIN_SESSION_COOKIE = "nasw_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const MAX_TOKEN_LENGTH = 1024;
const CLOCK_SKEW_TOLERANCE_SECONDS = 60;

// In-process revoked JTI store (jti -> expSec) so logged-out tokens cannot be replayed
const revokedJtis = new Map<string, number>();

function pruneRevokedJtis(nowSec: number): void {
  if (revokedJtis.size < 64) return;
  for (const [jti, expSec] of revokedJtis.entries()) {
    if (expSec <= nowSec) revokedJtis.delete(jti);
  }
}

export function revokeAdminSessionToken(
  token: string | undefined | null,
  secret: string = getEnv().ADMIN_SESSION_SECRET,
  nowMs: number = Date.now()
): boolean {
  const session = verifyAdminSessionToken(token, secret, nowMs);
  if (!session || !session.jti) return false;
  const nowSec = Math.floor(nowMs / 1000);
  pruneRevokedJtis(nowSec);
  revokedJtis.set(session.jti, session.exp);
  return true;
}

export interface AdminSession {
  readonly userId?: string;
  readonly username: string;
  readonly displayName?: string;
  readonly role: "admin" | AdminRole;
  readonly iat: number;
  readonly exp: number;
  readonly jti: string;
}

export function getSessionRole(session: AdminSession): AdminRole {
  return normalizeAdminRole(session.role);
}

export function getSessionDisplayName(session: AdminSession): string {
  return session.displayName?.trim() || session.username;
}

function constantTimeMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64, "utf8")
    .digest("base64url");
}

/**
 * Generates an scrypt password hash string suitable for ADMIN_PASSWORD_HASH.
 * Format: scrypt$<saltHex>$<derivedKeyHex>
 */
export function hashAdminPassword(password: string, saltHex?: string): string {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyScryptPasswordHash(password: string, encodedHash: string): boolean {
  const parts = encodedHash.trim().split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex || !/^[0-9a-f]+$/i.test(expectedHex)) return false;

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (expectedBuf.length !== 64) return false;
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function assertAdminAuthOperational(): { readonly ok: boolean; readonly reason?: string } {
  if (isStrictProductionDeployment() && isUsingDefaultAdminSecurity()) {
    return {
      ok: false,
      reason:
        "Konfigurasi keamanan admin production belum disetel. Atur ADMIN_PASSWORD (atau ADMIN_PASSWORD_HASH) dan ADMIN_SESSION_SECRET pada environment server."
    };
  }
  return { ok: true };
}

export function verifyAdminCredentials(
  username: string,
  password: string,
  expected?: {
    readonly username: string;
    readonly password?: string;
    readonly passwordHash?: string;
  }
): boolean {
  const env = expected ?? {
    username: getEnv().ADMIN_USERNAME,
    password: getEnv().ADMIN_PASSWORD,
    passwordHash: getEnv().ADMIN_PASSWORD_HASH
  };

  const userOk = constantTimeMatch(username.trim(), env.username);

  let passOk = false;
  if (env.passwordHash && env.passwordHash.trim().length > 0) {
    passOk = verifyScryptPasswordHash(password, env.passwordHash);
  } else if (typeof env.password === "string") {
    passOk = constantTimeMatch(password, env.password);
  }

  return userOk && passOk;
}

export function createAdminSessionToken(
  username: string,
  secret: string = getEnv().ADMIN_SESSION_SECRET,
  nowMs: number = Date.now(),
  meta?: {
    readonly userId?: string;
    readonly displayName?: string;
    readonly role?: "admin" | AdminRole;
  }
): string {
  const nowSec = Math.floor(nowMs / 1000);
  const session: AdminSession = {
    ...(meta?.userId ? { userId: meta.userId } : {}),
    username: username.trim(),
    ...(meta?.displayName ? { displayName: meta.displayName.trim() } : {}),
    role: meta?.role ?? "admin",
    iat: nowSec,
    exp: nowSec + ADMIN_SESSION_TTL_SECONDS,
    jti: crypto.randomBytes(12).toString("base64url")
  };
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const signature = signPayload(payloadB64, secret);
  return `${payloadB64}.${signature}`;
}

const ALLOWED_SESSION_ROLES = new Set<string>([
  "admin",
  "SUPER_ADMIN",
  "TREASURER",
  "SECRETARY",
  "STAFF"
]);

export function verifyAdminSessionToken(
  token: string | undefined | null,
  secret: string = getEnv().ADMIN_SESSION_SECRET,
  nowMs: number = Date.now()
): AdminSession | null {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayload(payloadB64, secret);
  if (!constantTimeMatch(providedSig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as Partial<AdminSession>;

    if (
      typeof decoded.role !== "string" ||
      !ALLOWED_SESSION_ROLES.has(decoded.role) ||
      typeof decoded.username !== "string" ||
      decoded.username.trim().length === 0 ||
      typeof decoded.exp !== "number" ||
      !Number.isFinite(decoded.exp)
    ) {
      return null;
    }

    const nowSec = Math.floor(nowMs / 1000);
    if (decoded.exp <= nowSec) {
      return null;
    }

    const iat = typeof decoded.iat === "number" && Number.isFinite(decoded.iat)
      ? decoded.iat
      : decoded.exp - ADMIN_SESSION_TTL_SECONDS;

    if (iat > nowSec + CLOCK_SKEW_TOLERANCE_SECONDS) {
      return null;
    }

    const jti = typeof decoded.jti === "string" ? decoded.jti : "";
    if (jti) {
      const revokedExp = revokedJtis.get(jti);
      if (revokedExp !== undefined) {
        if (revokedExp > nowSec) return null;
        revokedJtis.delete(jti);
      }
    }

    return {
      ...(typeof decoded.userId === "string" && decoded.userId ? { userId: decoded.userId } : {}),
      username: decoded.username,
      ...(typeof decoded.displayName === "string" && decoded.displayName
        ? { displayName: decoded.displayName }
        : {}),
      role: decoded.role as "admin" | AdminRole,
      iat,
      exp: decoded.exp,
      jti
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!assertAdminAuthOperational().ok) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

export function buildAdminCookieOptions(
  maxAgeSeconds: number = ADMIN_SESSION_TTL_SECONDS,
  request?: Request
) {
  const isProd = process.env.NODE_ENV === "production";
  const forwardedProto = request?.headers.get("x-forwarded-proto");
  const isHttpsRequest =
    forwardedProto === "https" ||
    Boolean(request?.url.startsWith("https://")) ||
    Boolean(process.env.VERCEL) ||
    getEnv().APP_URL.startsWith("https://");

  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProd && isHttpsRequest,
    path: "/",
    maxAge: maxAgeSeconds
  };
}
