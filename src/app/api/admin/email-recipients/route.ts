import { z } from "zod";
import { getEmailProviderStatus } from "@/infrastructure/email/registration-notifier";
import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole
} from "@/infrastructure/security/admin-auth";
import {
  isOriginAllowed,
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

const createRecipientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama penerima minimal 2 karakter.")
    .max(80, "Nama penerima maksimal 80 karakter."),
  roleLabel: z
    .string()
    .trim()
    .min(2, "Tugas / jabatan minimal 2 karakter.")
    .max(80, "Tugas / jabatan maksimal 80 karakter."),
  email: z
    .string()
    .trim()
    .email("Format alamat email tidak valid.")
    .max(120, "Alamat email maksimal 120 karakter."),
  categories: z
    .array(z.enum(VALID_NOTIFICATION_CATEGORIES as unknown as [string, ...string[]]))
    .min(1, "Pilih minimal 1 tugas notifikasi email."),
  active: z.boolean().optional().default(true)
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }

  try {
    const repo = createEmailRecipientRepository();
    const recipients = await repo.listAll();
    const providerStatus = getEmailProviderStatus();
    return noStoreJson({ recipients, providerStatus }, { status: 200 });
  } catch (error) {
    console.error(
      "[GET /api/admin/email-recipients] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal memuat daftar email penerima." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isOriginAllowed(request)) {
    return noStoreJson({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }

  if (!canManageEmailRecipients(getSessionRole(session))) {
    return noStoreJson(
      { error: "Akun Anda tidak memiliki izin menambah penerima email notifikasi." },
      { status: 403 }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 4096);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = createRecipientSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Data penerima email tidak valid.";
    return noStoreJson({ error: msg }, { status: 400 });
  }

  try {
    const repo = createEmailRecipientRepository();
    const existing = await repo.findByEmail(parsed.data.email);
    if (existing) {
      return noStoreJson(
        { error: "Alamat email tersebut sudah terdaftar di daftar penerima." },
        { status: 409 }
      );
    }

    const created = await repo.create({
      name: parsed.data.name,
      roleLabel: parsed.data.roleLabel,
      email: parsed.data.email,
      categories: parsed.data.categories as NotificationCategory[],
      active: parsed.data.active
    });

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "EMAIL_RECIPIENT_CREATE",
      entityType: "email_recipient",
      entityId: created.id,
      summary: `Menambahkan penerima email ${created.name} (${created.roleLabel} — ${created.email}).`
    });

    return noStoreJson({ recipient: created }, { status: 201 });
  } catch (error) {
    console.error(
      "[POST /api/admin/email-recipients] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal menambahkan email penerima." }, { status: 500 });
  }
}
