import { SECURITY_CONFIG } from "@/config/security";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";
import {
  getClientIp,
  isOriginAllowed,
  isValidRecordId,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import {
  deleteStudentUseCase,
  listStudentsUseCase,
  updateStudentUseCase
} from "@/modules/students/application/use-cases/manage-students";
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

    const repository = createStudentRepository();
    const updated = await updateStudentUseCase(repository, id, parsed.data);

    if (!updated) {
      return noStoreJson({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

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
    const repository = createStudentRepository();
    const removed = await deleteStudentUseCase(repository, id);

    if (!removed) {
      return noStoreJson({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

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
