import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/config/env";
import { SECURITY_CONFIG } from "@/config/security";
import { SITE_CONFIG } from "@/config/site";
import { SafeRegistrationNotifier } from "@/infrastructure/email/registration-notifier";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";
import { isActiveProgramSlug } from "@/modules/programs";
import { submitRegistrationUseCase } from "@/modules/registration/application/use-cases/submit-registration";
import { createRegistrationRepository } from "@/modules/registration/infrastructure/repositories/create-registration-repository";

const rateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.rateLimitWindowMs,
  SECURITY_CONFIG.rateLimitMaxRequests
);

function getClientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  return request.headers.get("x-real-ip") ?? "local-client";
}

function isOriginAllowed(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser or same-origin navigation without Origin header
  const allowed = new Set<string>([
    ...SECURITY_CONFIG.allowedOrigins,
    getEnv().APP_URL.replace(/\/$/, "")
  ]);
  const host = request.headers.get("host");
  if (host) {
    allowed.add(`http://${host}`);
    allowed.add(`https://${host}`);
  }
  return allowed.has(origin.replace(/\/$/, ""));
}

export async function POST(request: NextRequest) {
  if (!isOriginAllowed(request)) {
    return NextResponse.json(
      { ok: false, message: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (
    contentLengthHeader &&
    Number(contentLengthHeader) > SECURITY_CONFIG.registrationMaxBodyBytes
  ) {
    return NextResponse.json(
      { ok: false, message: "Ukuran data permintaan terlalu besar." },
      { status: 413 }
    );
  }

  const rateDecision = rateLimiter.check(getClientKey(request));
  if (!rateDecision.allowed) {
    return NextResponse.json(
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

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Body permintaan tidak dapat dibaca." },
      { status: 400 }
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > SECURITY_CONFIG.registrationMaxBodyBytes) {
    return NextResponse.json(
      { ok: false, message: "Ukuran data permintaan melebihi batas." },
      { status: 413 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, message: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const result = await submitRegistrationUseCase(parsedJson, {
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

    return NextResponse.json(
      {
        ok: false,
        code: result.code,
        message: result.message,
        fieldErrors: result.fieldErrors
      },
      { status: statusMap[result.code] }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      registrationNo: result.registration.registrationNo,
      status: result.registration.status
    },
    { status: 201 }
  );
}
