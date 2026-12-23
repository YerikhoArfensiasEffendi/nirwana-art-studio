import { z } from "zod";
import { SECURITY_CONFIG } from "@/config/security";
import {
  assertAdminAuthOperational,
  buildAdminCookieOptions,
  createAdminSessionToken,
  verifyAdminCredentials
} from "@/infrastructure/security/admin-auth";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";
import {
  getClientIp,
  isOriginAllowed,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";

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
  const userKey = `admin-login-user:${username.toLowerCase()}`;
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

  const valid = verifyAdminCredentials(username, password);
  if (!valid) {
    failedLoginByIp.check(ipKey);
    failedLoginByUser.check(userKey);
    return noStoreJson(
      { error: "Username atau password admin tidak sesuai." },
      { status: 401 }
    );
  }

  // Clear failed attempt counters upon successful authentication
  failedLoginByIp.reset(ipKey);
  failedLoginByUser.reset(userKey);

  const token = createAdminSessionToken(username);
  const response = noStoreJson(
    { authenticated: true, username },
    { status: 200 }
  );
  response.cookies.set({
    ...buildAdminCookieOptions(undefined, request),
    value: token
  });
  return response;
}
