import { z } from "zod";
import { SECURITY_CONFIG } from "@/config/security";
import {
  assertAdminAuthOperational,
  buildAdminCookieOptions,
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyScryptPasswordHash
} from "@/infrastructure/security/admin-auth";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";
import {
  getClientIp,
  isOriginAllowed,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import type { AdminRole } from "@/modules/admin-users/domain/admin-user";
import { createAdminUserRepository } from "@/modules/admin-users/infrastructure/admin-user-repository";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";

export const dynamic = "force-dynamic";

const failedLoginByIp = new MemoryRateLimiter(
  SECURITY_CONFIG.adminLoginWindowMs,
  SECURITY_CONFIG.adminLoginMaxFailedPerIp
);

const failedLoginByUser = new MemoryRateLimiter(
  SECURITY_CONFIG.adminLoginWindowMs,
  SECURITY_CONFIG.adminLoginMaxFailedPerUser
);

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi.").max(80),
  password: z.string().min(1, "Password wajib diisi.").max(200)
});

export async function POST(request: Request) {
  if (!isOriginAllowed(request)) {
    return noStoreJson(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const operational = assertAdminAuthOperational();
  if (!operational.ok) {
    return noStoreJson(
      { error: operational.reason ?? "Autentikasi admin belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipKey = `admin-login-ip:${ip}`;
  const ipStatus = failedLoginByIp.peek(ipKey);
  if (!ipStatus.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak percobaan login gagal. Silakan coba lagi nanti." },
      {
        status: 429,
        headers: { "Retry-After": String(ipStatus.retryAfterSeconds) }
      }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 2048);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = loginSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return noStoreJson(
      { error: "Username dan password wajib diisi." },
      { status: 400 }
    );
  }

  const { username, password } = parsed.data;
  const normalizedUsername = username.trim().toLowerCase();
  const userKey = `admin-login-user:${normalizedUsername}`;
  const userStatus = failedLoginByUser.peek(userKey);
  if (!userStatus.allowed) {
    return noStoreJson(
      { error: "Akun sementara dibatasi karena terlalu banyak percobaan login gagal." },
      {
        status: 429,
        headers: { "Retry-After": String(userStatus.retryAfterSeconds) }
      }
    );
  }

  let authenticatedMeta: {
    userId: string;
    username: string;
    displayName: string;
    role: AdminRole;
  } | null = null;

  try {
    const userRepo = createAdminUserRepository();
    const dbUser = await userRepo.findByUsername(normalizedUsername);
    if (dbUser) {
      if (!dbUser.active) {
        return noStoreJson(
          { error: "Akun pengurus ini sedang dinonaktifkan. Hubungi Pimpinan / Super Admin." },
          { status: 403 }
        );
      }
      if (verifyScryptPasswordHash(password, dbUser.passwordHash)) {
        authenticatedMeta = {
          userId: dbUser.id,
          username: dbUser.username,
          displayName: dbUser.displayName,
          role: dbUser.role
        };
        await userRepo
          .update(dbUser.id, { lastLoginAt: new Date().toISOString() })
          .catch(() => undefined);
      }
    }
  } catch (error) {
    console.error(
      "[POST /api/admin/auth/login] User repository check failed:",
      error instanceof Error ? error.message : "unknown"
    );
  }

  // Emergency / master Super Admin fallback via server environment credentials
  if (!authenticatedMeta && verifyAdminCredentials(username, password)) {
    authenticatedMeta = {
      userId: "env-super-admin",
      username: username.trim(),
      displayName: "Master Super Admin",
      role: "SUPER_ADMIN"
    };
  }

  if (!authenticatedMeta) {
    failedLoginByIp.check(ipKey);
    failedLoginByUser.check(userKey);
    return noStoreJson(
      { error: "Username atau password admin tidak sesuai." },
      { status: 401 }
    );
  }

  failedLoginByIp.reset(ipKey);
  failedLoginByUser.reset(userKey);

  const token = createAdminSessionToken(
    authenticatedMeta.username,
    undefined,
    Date.now(),
    {
      userId: authenticatedMeta.userId,
      displayName: authenticatedMeta.displayName,
      role: authenticatedMeta.role
    }
  );

  await recordAuditEvent({
    actorUsername: authenticatedMeta.username,
    actorDisplayName: authenticatedMeta.displayName,
    actorRole: authenticatedMeta.role,
    action: "LOGIN",
    entityType: "session",
    entityId: authenticatedMeta.userId,
    summary: `${authenticatedMeta.displayName} (${authenticatedMeta.username}) masuk ke Portal Admin.`
  });

  const response = noStoreJson(
    {
      authenticated: true,
      userId: authenticatedMeta.userId,
      username: authenticatedMeta.username,
      displayName: authenticatedMeta.displayName,
      role: authenticatedMeta.role
    },
    { status: 200 }
  );
  response.cookies.set({
    ...buildAdminCookieOptions(undefined, request),
    value: token
  });
  return response;
}
