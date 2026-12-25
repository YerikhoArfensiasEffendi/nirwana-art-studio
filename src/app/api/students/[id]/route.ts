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
  isValidRecordId,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import {
  canDeleteRecords,
  canManageStudents
} from "@/modules/admin-users/domain/admin-user";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";
import { createSppRepository } from "@/modules/spp/infrastructure/spp-repository";
import {
  deleteStudentUseCase,
  listStudentsUseCase,
  updateStudentUseCase
} from "@/modules/students/application/use-cases/manage-students";
import { formatIDR } from "@/modules/students/domain/entities/student";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { studentInputSchema } from "@/modules/students/presentation/schemas/student-schema";

export const dynamic = "force-dynamic";

const adminStudentItemRateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.adminApiWindowMs,
  SECURITY_CONFIG.adminApiMaxRequests
);

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  const limit = adminStudentItemRateLimiter.check(`student-item:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID siswa tidak valid." }, { status: 400 });
  }

  try {
    const repository = createStudentRepository();
    const student = await repository.findById(id);
    if (!student) {
      return noStoreJson({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }
    return noStoreJson({ student }, { status: 200 });
  } catch (error) {
    console.error(
      "[GET /api/students/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal mengambil data siswa." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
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

  const limit = adminStudentItemRateLimiter.check(`student-item:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID siswa tidak valid." }, { status: 400 });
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
          error: "Data pembaruan siswa tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const role = getSessionRole(session);
    if (!canManageStudents(role)) {
      return noStoreJson(
        { error: "Role akun Anda tidak memiliki izin memperbarui data siswa." },
        { status: 403 }
      );
    }

    const repository = createStudentRepository();
    const previous = await repository.findById(id);
    const updated = await updateStudentUseCase(repository, id, parsed.data);

    if (!updated) {
      return noStoreJson({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

    const paymentChanged =
      previous &&
      (previous.paymentStatus !== updated.paymentStatus ||
        previous.paidAmountIDR !== updated.paidAmountIDR);

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: role,
      action: paymentChanged ? "PAYMENT_UPDATE" : "STUDENT_UPDATE",
      entityType: "student",
      entityId: updated.id,
      summary: paymentChanged
        ? `Status bayar ${updated.fullName} (${updated.studentCode}) diubah: ${previous.paymentStatus} -> ${updated.paymentStatus} (masuk ${formatIDR(updated.paidAmountIDR)} / ${formatIDR(updated.totalDueIDR)}).`
        : `Memperbarui profil siswa ${updated.fullName} (${updated.studentCode}).`
    });

    const updatedList = await listStudentsUseCase(repository);
    return noStoreJson(
      {
        student: updated,
        summary: updatedList.summary
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[PATCH /api/students/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      { error: "Gagal memperbarui data siswa." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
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

  const limit = adminStudentItemRateLimiter.check(`student-item:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID siswa tidak valid." }, { status: 400 });
  }

  try {
    const role = getSessionRole(session);
    if (!canDeleteRecords(role)) {
      return noStoreJson(
        { error: "Hanya Super Admin atau Bendahara yang dapat menghapus data siswa." },
        { status: 403 }
      );
    }

    const repository = createStudentRepository();
    const target = await repository.findById(id);
    const removed = await deleteStudentUseCase(repository, id);

    if (!removed) {
      return noStoreJson({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

    await createSppRepository()
      .removeByStudent(id)
      .catch(() => undefined);

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: role,
      action: "STUDENT_DELETE",
      entityType: "student",
      entityId: id,
      summary: `Menghapus data siswa ${target?.fullName ?? id} (${target?.studentCode ?? "-"}).`
    });

    const updatedList = await listStudentsUseCase(repository);
    return noStoreJson(
      {
        deleted: true,
        summary: updatedList.summary
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[DELETE /api/students/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      { error: "Gagal menghapus data siswa." },
      { status: 500 }
    );
  }
}
