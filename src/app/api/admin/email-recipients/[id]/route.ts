import { z } from "zod";
import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole
} from "@/infrastructure/security/admin-auth";
import {
  isOriginAllowed,
  isValidRecordId,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import { canManageEmailRecipients } from "@/modules/admin-users/domain/admin-user";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";
import {
  VALID_NOTIFICATION_CATEGORIES,
  type NotificationCategory
} from "@/modules/notifications/domain/email-recipient";
import { createEmailRecipientRepository } from "@/modules/notifications/infrastructure/email-recipient-repository";

export const dynamic = "force-dynamic";

const updateRecipientSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  roleLabel: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email("Format alamat email tidak valid.").max(120).optional(),
  categories: z
    .array(z.enum(VALID_NOTIFICATION_CATEGORIES as unknown as [string, ...string[]]))
    .min(1, "Pilih minimal 1 tugas notifikasi email.")
    .optional(),
  active: z.boolean().optional()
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
  if (!canManageEmailRecipients(getSessionRole(session))) {
    return noStoreJson(
      { error: "Akun Anda tidak memiliki izin mengubah penerima email notifikasi." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID penerima email tidak valid." }, { status: 400 });
  }

  const bodyResult = await readJsonBodyWithLimit(request, 4096);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = updateRecipientSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Data pembaruan penerima email tidak valid.";
    return noStoreJson({ error: msg }, { status: 400 });
  }

  try {
    const repo = createEmailRecipientRepository();
    const existing = await repo.findById(id);
    if (!existing) {
      return noStoreJson({ error: "Penerima email tidak ditemukan." }, { status: 404 });
    }

    if (parsed.data.email) {
      const normalized = parsed.data.email.trim().toLowerCase();
      if (normalized !== existing.email.toLowerCase()) {
        const collision = await repo.findByEmail(normalized);
        if (collision && collision.id !== id) {
          return noStoreJson(
            { error: "Alamat email tersebut sudah dipakai penerima lain." },
            { status: 409 }
          );
        }
      }
    }

    const updated = await repo.update(id, {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.roleLabel !== undefined ? { roleLabel: parsed.data.roleLabel } : {}),
      ...(parsed.data.email !== undefined ? { email: parsed.data.email } : {}),
      ...(parsed.data.categories !== undefined
        ? { categories: parsed.data.categories as NotificationCategory[] }
        : {}),
      ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {})
    });

    if (!updated) {
      return noStoreJson({ error: "Penerima email tidak ditemukan." }, { status: 404 });
    }

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "EMAIL_RECIPIENT_UPDATE",
      entityType: "email_recipient",
      entityId: updated.id,
      summary: `Memperbarui penerima email ${updated.name} (${updated.email}, ${updated.active ? "aktif" : "nonaktif"}).`
    });

    return noStoreJson({ recipient: updated }, { status: 200 });
  } catch (error) {
    console.error(
      "[PATCH /api/admin/email-recipients/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal memperbarui penerima email." }, { status: 500 });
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
  if (!canManageEmailRecipients(getSessionRole(session))) {
    return noStoreJson(
      { error: "Akun Anda tidak memiliki izin menghapus penerima email notifikasi." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID penerima email tidak valid." }, { status: 400 });
  }

  try {
    const repo = createEmailRecipientRepository();
    const existing = await repo.findById(id);
    if (!existing) {
      return noStoreJson({ error: "Penerima email tidak ditemukan." }, { status: 404 });
    }

    await repo.remove(id);

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "EMAIL_RECIPIENT_DELETE",
      entityType: "email_recipient",
      entityId: id,
      summary: `Menghapus penerima email ${existing.name} (${existing.email}).`
    });

    return noStoreJson({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error(
      "[DELETE /api/admin/email-recipients/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal menghapus penerima email." }, { status: 500 });
  }
}
