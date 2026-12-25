import { SECURITY_CONFIG } from "@/config/security";
import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole
} from "@/infrastructure/security/admin-auth";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";
import {
  getClientIp,
  isOriginAllowed,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import { canManageStudents } from "@/modules/admin-users/domain/admin-user";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";
import {
  createStudentUseCase,
  listStudentsUseCase
} from "@/modules/students/application/use-cases/manage-students";
import { formatIDR } from "@/modules/students/domain/entities/student";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { studentInputSchema } from "@/modules/students/presentation/schemas/student-schema";

export const dynamic = "force-dynamic";

const adminStudentRateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.adminApiWindowMs,
  SECURITY_CONFIG.adminApiMaxRequests
);

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  const limit = adminStudentRateLimiter.check(`students-get:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const repository = createStudentRepository();
    const data = await listStudentsUseCase(repository);
    return noStoreJson(data, { status: 200 });
  } catch (error) {
    console.error("[GET /api/students] Failed:", error instanceof Error ? error.message : "unknown");
    return noStoreJson(
      { error: "Gagal memuat data siswa. Silakan coba lagi." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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
  const role = getSessionRole(session);
  if (!canManageStudents(role)) {
    return noStoreJson(
      { error: "Role akun Anda tidak memiliki izin menambah siswa baru." },
      { status: 403 }
    );
  }

  const limit = adminStudentRateLimiter.check(`students-write:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, SECURITY_CONFIG.adminMaxBodyBytes);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  try {
    const parsed = studentInputSchema.safeParse(bodyResult.data);

    if (!parsed.success) {
      return noStoreJson(
        {
          error: "Data siswa belum lengkap atau tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const repository = createStudentRepository();
    const created = await createStudentUseCase(repository, parsed.data);
    const updatedList = await listStudentsUseCase(repository);

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: role,
      action: "STUDENT_CREATE",
      entityType: "student",
      entityId: created.id,
      summary: `Menambahkan siswa ${created.fullName} (${created.studentCode}) — tagihan ${formatIDR(created.totalDueIDR)} (${created.paymentStatus}).`
    });

    return noStoreJson(
      {
        student: created,
        summary: updatedList.summary
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/students] Failed:", error instanceof Error ? error.message : "unknown");
    return noStoreJson(
      { error: "Gagal menyimpan data siswa baru." },
      { status: 500 }
    );
  }
}
