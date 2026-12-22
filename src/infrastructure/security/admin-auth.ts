import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getEnv } from "@/config/env";

export const ADMIN_SESSION_COOKIE = "nasw_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface AdminSession {
  readonly username: string;
  readonly role: "admin";
  readonly exp: number;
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

export function verifyAdminCredentials(
  username: string,
  password: string,
  expected?: { readonly username: string; readonly password: string }
): boolean {
  const env = expected ?? {
    username: getEnv().ADMIN_USERNAME,
    password: getEnv().ADMIN_PASSWORD
  };
  return (
    constantTimeMatch(username.trim(), env.username) &&
    constantTimeMatch(password, env.password)
  );
}

export function createAdminSessionToken(
  username: string,
  secret: string = getEnv().ADMIN_SESSION_SECRET,
  nowMs: number = Date.now()
): string {
  const session: AdminSession = {
    username,
    role: "admin",
    exp: Math.floor(nowMs / 1000) + ADMIN_SESSION_TTL_SECONDS
  };
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const signature = signPayload(payloadB64, secret);
  return `${payloadB64}.${signature}`;
}

export function verifyAdminSessionToken(
  token: string | undefined | null,
  secret: string = getEnv().ADMIN_SESSION_SECRET,
  nowMs: number = Date.now()
): AdminSession | null {
  if (!token) return null;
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
      decoded.role !== "admin" ||
      typeof decoded.username !== "string" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    if (decoded.exp <= Math.floor(nowMs / 1000)) {
      return null;
    }

    return {
      username: decoded.username,
      role: "admin",
      exp: decoded.exp
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

export function buildAdminCookieOptions(maxAgeSeconds: number = ADMIN_SESSION_TTL_SECONDS) {
  const isProd = process.env.NODE_ENV === "production";
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProd && Boolean(process.env.VERCEL || getEnv().APP_URL.startsWith("https://")),
    path: "/",
    maxAge: maxAgeSeconds
  };
}
