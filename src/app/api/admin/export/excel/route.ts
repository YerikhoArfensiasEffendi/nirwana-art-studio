import { z } from "zod";
import { SECURITY_CONFIG } from "@/config/security";
import { generateAdminExcelBuffer } from "@/infrastructure/export/excel-report-generator";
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
import { ADMIN_ROLE_LABELS } from "@/modules/admin-users/domain/admin-user";
import { sanitizeExcelFileName } from "@/shared/utils/admin-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const excelExportRateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.adminApiWindowMs,
  SECURITY_CONFIG.adminApiMaxRequests
);

const reportColumnSchema = z.object({
  key: z.string().trim().min(1).max(60),
  header: z.string().trim().min(1).max(80),
  type: z.enum(["index", "text", "code", "date", "currency", "status", "number"]),
  width: z.number().min(4).max(60),
  sumInFooter: z.boolean().optional()
});

const summaryCardSchema = z.object({
  label: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(120),
  tone: z.enum(["neutral", "success", "danger", "warning", "accent"]).optional()
});

const cellValueSchema = z.union([z.string().max(1000), z.number(), z.null()]).optional();

const adminReportPayloadSchema = z.object({
  fileNameBase: z.string().trim().min(1).max(120),
  sheetName: z.string().trim().min(1).max(40),
  documentTitle: z.string().trim().min(1).max(140),
  documentSubtitle: z.string().trim().max(240).optional(),
  reportCode: z.string().trim().max(60).optional(),
  orientation: z.enum(["landscape", "portrait"]).optional(),
  summaryCards: z.array(summaryCardSchema).max(8).optional(),
  columns: z.array(reportColumnSchema).min(1).max(24),
  rows: z.array(z.record(z.string(), cellValueSchema)).max(2000),
  footerNote: z.string().trim().max(400).optional()
});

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

  const limit = excelExportRateLimiter.check(`excel-export:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan ekspor. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 1_500_000);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = adminReportPayloadSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return noStoreJson(
      { error: "Format data laporan tidak valid untuk ekspor Excel." },
      { status: 400 }
    );
  }

  try {
    const role = getSessionRole(session);
    const buffer = await generateAdminExcelBuffer({
      ...parsed.data,
      printedByName: getSessionDisplayName(session),
      printedByRole: ADMIN_ROLE_LABELS[role],
      generatedAtIso: new Date().toISOString()
    });

    const safeFileName = `${sanitizeExcelFileName(parsed.data.fileNameBase)}.xlsx`;

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${safeFileName}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        Pragma: "no-cache"
      }
    });
  } catch (error) {
    console.error(
      "[POST /api/admin/export/excel] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson(
      { error: "Gagal menghasilkan file Excel. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
