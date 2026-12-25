import { z } from "zod";
import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole,
  hashAdminPassword
} from "@/infrastructure/security/admin-auth";
import {
  isOriginAllowed,
  isValidRecordId,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import {
  canManageUsers,
  toPublicAdminUser,
  VALID_ADMIN_ROLES,
  type AdminRole
} from "@/modules/admin-users/domain/admin-user";
import { createAdminUserRepository } from "@/modules/admin-users/infrastructure/admin-user-repository";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";

export const dynamic = "force-dynamic";

const updateUserSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  role: z.enum(VALID_ADMIN_ROLES as unknown as [string, ...string[]]).optional(),
  active: z.boolean().optional(),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter.").max(128).optional()
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isOriginAllowed(request)) {
    return noStoreJson({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }
  if (!canManageUsers(getSessionRole(session))) {
    return noStoreJson(
      { error: "Hanya Super Admin (Pimpinan) yang dapat mengubah akun pengurus." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID akun tidak valid." }, { status: 400 });
  }

  const bodyResult = await readJsonBodyWithLimit(request, 4096);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = updateUserSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Data pembaruan akun tidak valid.";
    return noStoreJson({ error: msg }, { status: 400 });
  }

  try {
    const repo = createAdminUserRepository();
    const target = await repo.findById(id);
    if (!target) {
      return noStoreJson({ error: "Akun pengurus tidak ditemukan." }, { status: 404 });
    }

    // Protect against disabling or demoting the last active SUPER_ADMIN
    const allUsers = await repo.listAll();
    const activeSuperAdmins = allUsers.filter((u) => u.active && u.role === "SUPER_ADMIN");
    const isLastSuperAdmin =
      target.role === "SUPER_ADMIN" &&
      target.active &&
      activeSuperAdmins.length <= 1;

    if (
      isLastSuperAdmin &&
      (parsed.data.active === false ||
        (parsed.data.role !== undefined && parsed.data.role !== "SUPER_ADMIN"))
    ) {
      return noStoreJson(
        { error: "Tidak dapat menonaktifkan atau menurunkan Super Admin aktif terakhir." },
        { status: 400 }
      );
    }

    const updated = await repo.update(id, {
      ...(parsed.data.displayName !== undefined ? { displayName: parsed.data.displayName } : {}),
      ...(parsed.data.role !== undefined ? { role: parsed.data.role as AdminRole } : {}),
      ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
      ...(parsed.data.newPassword
        ? { passwordHash: hashAdminPassword(parsed.data.newPassword) }
        : {})
    });

    if (!updated) {
      return noStoreJson({ error: "Akun pengurus tidak ditemukan." }, { status: 404 });
    }

    const changes: string[] = [];
    if (parsed.data.role) changes.push(`role -> ${parsed.data.role}`);
    if (parsed.data.active !== undefined) {
      changes.push(parsed.data.active ? "diaktifkan" : "dinonaktifkan");
    }
    if (parsed.data.newPassword) changes.push("password direset");
    if (parsed.data.displayName) changes.push(`nama -> ${parsed.data.displayName}`);

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "USER_UPDATE",
      entityType: "admin_user",
      entityId: updated.id,
      summary: `Memperbarui akun @${updated.username} (${changes.join(", ") || "profil"}).`
    });

    return noStoreJson({ user: toPublicAdminUser(updated) }, { status: 200 });
  } catch (error) {
    console.error(
      "[PATCH /api/admin/users/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal memperbarui akun pengurus." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isOriginAllowed(request)) {
    return noStoreJson({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }
  if (!canManageUsers(getSessionRole(session))) {
    return noStoreJson(
      { error: "Hanya Super Admin (Pimpinan) yang dapat menghapus akun pengurus." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID akun tidak valid." }, { status: 400 });
  }

  try {
    const repo = createAdminUserRepository();
    const target = await repo.findById(id);
    if (!target) {
      return noStoreJson({ error: "Akun pengurus tidak ditemukan." }, { status: 404 });
    }

    if (target.username.toLowerCase() === session.username.toLowerCase()) {
      return noStoreJson(
        { error: "Tidak dapat menghapus akun yang sedang Anda gunakan." },
        { status: 400 }
      );
    }

    const allUsers = await repo.listAll();
    const activeSuperAdmins = allUsers.filter((u) => u.active && u.role === "SUPER_ADMIN");
    if (target.role === "SUPER_ADMIN" && target.active && activeSuperAdmins.length <= 1) {
      return noStoreJson(
        { error: "Tidak dapat menghapus Super Admin aktif terakhir." },
        { status: 400 }
      );
    }

    await repo.remove(id);

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "USER_DELETE",
      entityType: "admin_user",
      entityId: id,
      summary: `Menghapus akun pengurus ${target.displayName} (@${target.username}).`
    });

    return noStoreJson({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error(
      "[DELETE /api/admin/users/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal menghapus akun pengurus." }, { status: 500 });
  }
}
