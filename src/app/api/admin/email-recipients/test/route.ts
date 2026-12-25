import { z } from "zod";
import { sendTestNotificationEmail } from "@/infrastructure/email/registration-notifier";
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
import { createEmailRecipientRepository } from "@/modules/notifications/infrastructure/email-recipient-repository";

export const dynamic = "force-dynamic";

const testEmailSchema = z.object({
  email: z.string().trim().email("Format email tujuan uji tidak valid.").optional()
});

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
      { error: "Akun Anda tidak memiliki izin mengirim uji coba email." },
      { status: 403 }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 2048);
  const rawBody = bodyResult.ok ? bodyResult.data : {};
  const parsed = testEmailSchema.safeParse(rawBody ?? {});
  if (!parsed.success) {
    return noStoreJson(
      { error: parsed.error.issues[0]?.message ?? "Email tujuan uji tidak valid." },
      { status: 400 }
    );
  }

  try {
    let targets: string[] = [];
    if (parsed.data.email) {
      targets = [parsed.data.email.toLowerCase()];
    } else {
      const repo = createEmailRecipientRepository();
      const all = await repo.listAll();
      targets = all.filter((r) => r.active).map((r) => r.email);
    }

    const actor = getSessionDisplayName(session);
    const result = await sendTestNotificationEmail(targets, actor);

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: actor,
      actorRole: getSessionRole(session),
      action: "EMAIL_TEST",
      entityType: "email_recipient",
      entityId: null,
      summary: `Mengirim email uji coba ke ${result.count} penerima (${targets.join(", ")}).`
    });

    return noStoreJson(
      {
        sent: result.sent,
        count: result.count,
        recipients: targets
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[POST /api/admin/email-recipients/test] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      {
        error:
          error instanceof Error
            ? `Gagal mengirim email uji coba: ${error.message}`
            : "Gagal mengirim email uji coba."
      },
      { status: 500 }
    );
  }
}
