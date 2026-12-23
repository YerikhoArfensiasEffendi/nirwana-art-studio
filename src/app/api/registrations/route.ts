import { NextRequest } from "next/server";
import { SECURITY_CONFIG } from "@/config/security";
import { SITE_CONFIG } from "@/config/site";
import { SafeRegistrationNotifier } from "@/infrastructure/email/registration-notifier";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";
import {
  getClientIp,
  isOriginAllowed,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import { isActiveProgramSlug } from "@/modules/programs";
import { listRegistrationsUseCase } from "@/modules/registration/application/use-cases/manage-registrations";
import { submitRegistrationUseCase } from "@/modules/registration/application/use-cases/submit-registration";
import { createRegistrationRepository } from "@/modules/registration/infrastructure/repositories/create-registration-repository";

export const dynamic = "force-dynamic";

const publicPostRateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.rateLimitWindowMs,
  SECURITY_CONFIG.rateLimitMaxRequests
);

const adminGetRateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.adminApiWindowMs,
  SECURITY_CONFIG.adminApiMaxRequests
);

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  const limit = adminGetRateLimiter.check(`reg-list:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const repository = createRegistrationRepository();
    const data = await listRegistrationsUseCase(repository);
    return noStoreJson(data, { status: 200 });
  } catch (error) {
    console.error(
      "[GET /api/registrations] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      { error: "Gagal memuat data pendaftaran online." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isOriginAllowed(request)) {
    return noStoreJson(
      { ok: false, message: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const rateDecision = publicPostRateLimiter.check(getClientIp(request));
  if (!rateDecision.allowed) {
    return noStoreJson(
      {
        ok: false,
        message: "Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit."
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateDecision.retryAfterSeconds) }
      }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(
    request,
    SECURITY_CONFIG.registrationMaxBodyBytes
  );
  if (!bodyResult.ok) {
    return noStoreJson(
      { ok: false, message: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const result = await submitRegistrationUseCase(bodyResult.data, {
    repository: createRegistrationRepository(),
    notifier: new SafeRegistrationNotifier(),
    isActiveProgramSlug,
    consentVersion: SITE_CONFIG.consentVersion,
    deduplicationWindowMs: SECURITY_CONFIG.deduplicationWindowMs
  });

  if (!result.ok) {
    const statusMap = {
      VALIDATION_ERROR: 400,
      INVALID_PROGRAM: 400,
      SPAM_DETECTED: 400,
      DUPLICATE_SUBMISSION: 409,
      STORAGE_ERROR: 500
    } as const;

    return noStoreJson(
      {
        ok: false,
        code: result.code,
        message: result.message,
        fieldErrors: result.fieldErrors
      },
      { status: statusMap[result.code] }
    );
  }

  return noStoreJson(
    {
      ok: true,
      registrationNo: result.registration.registrationNo,
      status: result.registration.status
    },
    { status: 201 }
  );
}
