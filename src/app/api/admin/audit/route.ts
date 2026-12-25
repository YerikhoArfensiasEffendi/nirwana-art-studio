import {
  getAdminSession,
  getSessionRole
} from "@/infrastructure/security/admin-auth";
import { noStoreJson } from "@/infrastructure/security/request-guard";
import { canViewAudit } from "@/modules/admin-users/domain/admin-user";
import { createAuditLogRepository } from "@/modules/audit/infrastructure/audit-log-repository";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }
  if (!canViewAudit(getSessionRole(session))) {
    return noStoreJson(
      { error: "Akun Anda tidak memiliki akses melihat log aktivitas." },
      { status: 403 }
    );
  }

  try {
    const url = new URL(request.url);
    const rawLimit = Number(url.searchParams.get("limit") ?? "100");
    const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(10, rawLimit)) : 100;

    const repo = createAuditLogRepository();
    const logs = await repo.listRecent(limit);
    return noStoreJson({ logs }, { status: 200 });
  } catch (error) {
    console.error(
      "[GET /api/admin/audit] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal memuat log aktivitas." }, { status: 500 });
  }
}
