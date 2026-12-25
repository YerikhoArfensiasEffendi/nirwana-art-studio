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
import { canManageFinance } from "@/modules/admin-users/domain/admin-user";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";
import {
  buildMonthlySppLedger,
  computeStudentMonthlySppDue,
  getCurrentSppPeriod,
  isValidSppPeriod,
  type SppStatus
} from "@/modules/spp/domain/spp-record";
import { createSppRepository } from "@/modules/spp/infrastructure/spp-repository";
import {
  formatIDR,
  generateReceiptNumber
} from "@/modules/students/domain/entities/student";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";

export const dynamic = "force-dynamic";

const sppRateLimiter = new MemoryRateLimiter(
  SECURITY_CONFIG.adminApiWindowMs,
  SECURITY_CONFIG.adminApiMaxRequests
);

const upsertSppSchema = z.object({
  studentId: z.string().refine(isValidRecordId, "ID siswa tidak valid."),
  period: z.string().refine(isValidSppPeriod, "Format periode harus YYYY-MM."),
  status: z.enum(["UNPAID", "PARTIAL", "PAID", "WAIVED"]),
  amountPaidIDR: z.number().int().min(0).max(5000000).optional(),
  notes: z.string().trim().max(250).optional().default("")
});

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }

  const limit = sppRateLimiter.check(`spp-get:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const url = new URL(request.url);
    const requestedPeriod = url.searchParams.get("period") ?? getCurrentSppPeriod();
    if (!isValidSppPeriod(requestedPeriod)) {
      return noStoreJson({ error: "Format periode harus YYYY-MM." }, { status: 400 });
    }

    const studentRepo = createStudentRepository();
    const sppRepo = createSppRepository();
    const [students, records] = await Promise.all([
      studentRepo.listAll(),
      sppRepo.listByPeriod(requestedPeriod)
    ]);

    const ledger = buildMonthlySppLedger(students, records, requestedPeriod);
    return noStoreJson(ledger, { status: 200 });
  } catch (error) {
    console.error("[GET /api/spp] Failed:", error instanceof Error ? error.message : "unknown");
    return noStoreJson({ error: "Gagal memuat buku SPP bulanan." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!isOriginAllowed(request)) {
    return noStoreJson({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }

  if (!canManageFinance(getSessionRole(session))) {
    return noStoreJson(
      { error: "Hanya Super Admin atau Bendahara yang dapat mencatat pembayaran SPP." },
      { status: 403 }
    );
  }

  const limit = sppRateLimiter.check(`spp-put:${getClientIp(request)}`);
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 4096);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = upsertSppSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Data pencatatan SPP tidak valid.";
    return noStoreJson({ error: msg }, { status: 400 });
  }

  try {
    const studentRepo = createStudentRepository();
    const student = await studentRepo.findById(parsed.data.studentId);
    if (!student) {
      return noStoreJson({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

    const amountDueIDR = computeStudentMonthlySppDue(student);
    let finalStatus: SppStatus = parsed.data.status;
    let finalPaid = 0;

    if (finalStatus === "WAIVED" || amountDueIDR === 0) {
      finalStatus = "WAIVED";
      finalPaid = 0;
    } else if (finalStatus === "PAID") {
      finalPaid = amountDueIDR;
    } else if (finalStatus === "PARTIAL") {
      const rawPaid = Math.max(0, Math.round(parsed.data.amountPaidIDR ?? 0));
      if (rawPaid >= amountDueIDR) {
        finalStatus = "PAID";
        finalPaid = amountDueIDR;
      } else if (rawPaid === 0) {
        finalStatus = "UNPAID";
        finalPaid = 0;
      } else {
        finalPaid = rawPaid;
      }
    } else {
      finalPaid = 0;
    }

    const actorName = getSessionDisplayName(session);
    const sppRepo = createSppRepository();
    const existingRecords = await sppRepo.listByStudent(student.id);
    const existingForPeriod = existingRecords.find((r) => r.period === parsed.data.period);
    const receiptNo =
      finalStatus === "PAID" || finalStatus === "PARTIAL"
        ? existingForPeriod?.receiptNo ??
          generateReceiptNumber("SPP", parsed.data.period, student.studentCode)
        : null;

    const saved = await sppRepo.upsert({
      studentId: student.id,
      period: parsed.data.period,
      amountDueIDR,
      amountPaidIDR: finalPaid,
      status: finalStatus,
      receiptNo,
      paidAt: finalStatus === "PAID" || finalStatus === "PARTIAL" ? new Date().toISOString() : null,
      recordedBy: actorName,
      notes: parsed.data.notes || null
    });

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: actorName,
      actorRole: getSessionRole(session),
      action: "SPP_RECORD",
      entityType: "spp",
      entityId: `${student.id}:${parsed.data.period}`,
      summary: `SPP ${parsed.data.period} — ${student.fullName} (${student.studentCode}) dicatat ${finalStatus} (${formatIDR(finalPaid)} / ${formatIDR(amountDueIDR)}).`
    });

    const [students, periodRecords] = await Promise.all([
      studentRepo.listAll(),
      sppRepo.listByPeriod(parsed.data.period)
    ]);
    const ledger = buildMonthlySppLedger(students, periodRecords, parsed.data.period);

    return noStoreJson({ record: saved, ...ledger }, { status: 200 });
  } catch (error) {
    console.error("[PUT /api/spp] Failed:", error instanceof Error ? error.message : "unknown");
    return noStoreJson({ error: "Gagal menyimpan catatan SPP bulanan." }, { status: 500 });
  }
}
