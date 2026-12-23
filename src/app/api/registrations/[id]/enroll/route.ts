import { SECURITY_CONFIG } from "@/config/security";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";
import {
  getClientIp,
  isOriginAllowed,
  isValidRecordId,
  noStoreJson
} from "@/infrastructure/security/request-guard";
import {
  enrollRegistrationAsStudentUseCase,
  listRegistrationsUseCase
} from "@/modules/registration/application/use-cases/manage-registrations";
import { createRegistrationRepository } from "@/modules/registration/infrastructure/repositories/create-registration-repository";
import { listStudentsUseCase } from "@/modules/students/application/use-cases/manage-students";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";

export const dynamic = "force-dynamic";

const enrollRateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.adminApiWindowMs,
  SECURITY_CONFIG.adminApiMaxRequests
);

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  if (!isOriginAllowed(request)) {
    return noStoreJson(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const session = await getAdminSession();
  if (!session) {
    return noStoreJson(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  const limit = enrollRateLimiter.check(`reg-enroll:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID pendaftaran tidak valid." }, { status: 400 });
  }

  try {
    const registrationRepo = createRegistrationRepository();
    const studentRepo = createStudentRepository();

    const result = await enrollRegistrationAsStudentUseCase(
      registrationRepo,
      studentRepo,
      id
    );

    if (!result.ok) {
      const status =
        result.code === "NOT_FOUND"
          ? 404
          : result.code === "ALREADY_ACCEPTED"
            ? 409
            : 400;
      return noStoreJson({ error: result.message, code: result.code }, { status });
    }

    const [regList, studentList] = await Promise.all([
      listRegistrationsUseCase(registrationRepo),
      listStudentsUseCase(studentRepo)
    ]);

    return noStoreJson(
      {
        student: result.student,
        registration: result.registration,
        registrationSummary: regList.summary,
        studentSummary: studentList.summary
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "[POST /api/registrations/[id]/enroll] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      { error: "Gagal menerima pendaftar menjadi siswa aktif." },
      { status: 500 }
    );
  }
}
