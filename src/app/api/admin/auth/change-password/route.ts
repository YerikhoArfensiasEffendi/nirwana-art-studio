import { z } from "zod";
import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole,
  hashAdminPassword,
  verifyScryptPasswordHash
} from "@/infrastructure/security/admin-auth";
import {
  isOriginAllowed,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import { createAdminUserRepository } from "@/modules/admin-users/infrastructure/admin-user-repository";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";

export const dynamic = "force-dynamic";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi.").max(200),
  newPassword: z
    .string()
    .min(8, "Password baru minimal 8 karakter.")
    .max(128, "Password baru maksimal 128 karakter.")
});

export async function POST(request: Request) {
  if (!isOriginAllowed(request)) {
    return noStoreJson({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }

  const bodyResult = await readJsonBodyWithLimit(request, 2048);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = changePasswordSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Data ganti password tidak valid.";
    return noStoreJson({ error: msg }, { status: 400 });
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return noStoreJson(
      { error: "Password baru tidak boleh sama dengan password lama." },
      { status: 400 }
    );
  }

  try {
    const repo = createAdminUserRepository();
    const user = await repo.findByUsername(session.username);
    if (!user) {
      return noStoreJson(
        {
          error:
            "Akun Master Environment tidak dapat diubah dari UI. Gunakan akun pengurus (waket/dinta/karin/damar) atau ubah env ADMIN_PASSWORD_HASH di Vercel."
        },
        { status: 400 }
      );
    }

    if (!verifyScryptPasswordHash(parsed.data.currentPassword, user.passwordHash)) {
      return noStoreJson({ error: "Password saat ini tidak sesuai." }, { status: 400 });
    }

    await repo.update(user.id, {
      passwordHash: hashAdminPassword(parsed.data.newPassword)
    });

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "PASSWORD_CHANGE",
      entityType: "admin_user",
      entityId: user.id,
      summary: `${getSessionDisplayName(session)} memperbarui password akunnya sendiri.`
    });

    return noStoreJson({ ok: true, message: "Password berhasil diperbarui." }, { status: 200 });
  } catch (error) {
    console.error(
      "[POST /api/admin/auth/change-password] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal memperbarui password." }, { status: 500 });
  }
}
