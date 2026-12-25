import { z } from "zod";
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
import {
  deleteRegistrationUseCase,
  listRegistrationsUseCase,
  updateRegistrationStatusUseCase
} from "@/modules/registration/application/use-cases/manage-registrations";
import { createRegistrationRepository } from "@/modules/registration/infrastructure/repositories/create-registration-repository";

export const dynamic = "force-dynamic";

const adminRegItemLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.adminApiWindowMs,
  SECURITY_CONFIG.adminApiMaxRequests
);

const statusPatchSchema = z.object({
  status: z.enum(["PENDING", "CONTACTED", "ACCEPTED", "REJECTED"])
});

interface RouteContext {
  params: Promise<{ id: string }>;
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

  const limit = adminRegItemLimiter.check(`reg-item:${getClientIp(request)}`);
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

  const bodyResult = await readJsonBodyWithLimit(request, 2048);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = statusPatchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return noStoreJson(
      { error: "Status pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  try {
    const role = getSessionRole(session);
    if (!canManageStudents(role)) {
      return noStoreJson(
        { error: "Role akun Anda tidak memiliki izin mengubah status pendaftaran." },
        { status: 403 }
      );
    }

    const repository = createRegistrationRepository();
    const updated = await updateRegistrationStatusUseCase(
      repository,
      id,
      parsed.data.status
    );

    if (!updated) {
      return noStoreJson(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: role,
      action: "REG_STATUS",
      entityType: "registration",
      entityId: updated.id,
      summary: `Status pendaftaran ${updated.fullName} (${updated.registrationNo}) diubah ke ${updated.status}.`
    });

    const updatedList = await listRegistrationsUseCase(repository);
    return noStoreJson(
      {
        registration: updated,
        summary: updatedList.summary
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[PATCH /api/registrations/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      { error: "Gagal memperbarui status pendaftaran." },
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

  const limit = adminRegItemLimiter.check(`reg-item:${getClientIp(request)}`);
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
    const role = getSessionRole(session);
    if (!canDeleteRecords(role)) {
      return noStoreJson(
        { error: "Hanya Super Admin atau Bendahara yang dapat menghapus data pendaftaran." },
        { status: 403 }
      );
    }

    const repository = createRegistrationRepository();
    const target = await repository.findById(id);
    const removed = await deleteRegistrationUseCase(repository, id);

    if (!removed) {
      return noStoreJson(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: role,
      action: "REG_DELETE",
      entityType: "registration",
      entityId: id,
      summary: `Menghapus data pendaftaran ${target?.fullName ?? id} (${target?.registrationNo ?? "-"}).`
    });

    const updatedList = await listRegistrationsUseCase(repository);
    return noStoreJson(
      {
        deleted: true,
        summary: updatedList.summary
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[DELETE /api/registrations/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      { error: "Gagal menghapus data pendaftaran." },
      { status: 500 }
    );
  }
}
