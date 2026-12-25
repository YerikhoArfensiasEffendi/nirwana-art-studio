import type { AuditLogRecord } from "@/modules/audit/domain/audit-log";
import type { DanceProgram } from "@/modules/programs";
import type { SerializedRegistration } from "@/modules/registration/application/use-cases/manage-registrations";
import type { RegistrationStatus } from "@/modules/registration/domain/entities/registration";
import type { MonthlySppSummary, SppLedgerRow } from "@/modules/spp/domain/spp-record";
import {
  formatIDR,
  getStudentMembershipStatus,
  getStudentSppStartPeriod,
  getStudentUniformStatus,
  MEMBERSHIP_STATUS_LABELS,
  UNIFORM_STATUS_LABELS,
  type PaymentStatus,
  type StudentRecord
} from "@/modules/students/domain/entities/student";
import {
  formatShortDateId,
  type AdminReportPayload
} from "@/shared/utils/admin-report";
import { formatPeriodIndonesian } from "@/shared/utils/whatsapp-templates";

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  PAID: "Lunas",
  PARTIAL: "Cicilan",
  UNPAID: "Belum Bayar"
};

const REGISTRATION_LABELS: Record<RegistrationStatus, string> = {
  PENDING: "Menunggu",
  CONTACTED: "Dihubungi",
  ACCEPTED: "Diterima",
  REJECTED: "Ditolak"
};

function formatPhoneLocal(phone: string | null | undefined): string {
  if (!phone) return "";
  const trimmed = phone.trim();
  if (trimmed.startsWith("+62")) {
    return `0${trimmed.slice(3)}`;
  }
  if (trimmed.startsWith("62") && trimmed.length >= 10) {
    return `0${trimmed.slice(2)}`;
  }
  return trimmed;
}

function todayDateStamp(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
  return parts;
}

export function buildStudentsReportPayload(params: {
  readonly students: readonly StudentRecord[];
  readonly programs: readonly DanceProgram[];
  readonly mode: "all" | "scholarship" | "unpaid" | "cards";
  readonly filterDescription?: string;
  readonly printedByName: string;
  readonly printedByRole: string;
}): AdminReportPayload {
  const { students, programs, mode, filterDescription, printedByName, printedByRole } = params;
  const programMap = new Map(programs.map((p) => [p.slug, p]));
  const dateStamp = todayDateStamp();

  const titleMap: Record<typeof mode, { title: string; sheet: string; file: string; code: string }> = {
    all: {
      title: "LAPORAN DATA SISWA & PEMBAYARAN",
      sheet: "Data Siswa",
      file: `NASW-Laporan-Data-Siswa-${dateStamp}`,
      code: "LAP-SISWA/NASW"
    },
    scholarship: {
      title: "LAPORAN PENERIMA BEASISWA SANGGAR",
      sheet: "Penerima Beasiswa",
      file: `NASW-Laporan-Beasiswa-${dateStamp}`,
      code: "LAP-BEASISWA/NASW"
    },
    unpaid: {
      title: "LAPORAN TAGIHAN SISWA BELUM LUNAS",
      sheet: "Tagihan Belum Lunas",
      file: `NASW-Laporan-Tagihan-Belum-Lunas-${dateStamp}`,
      code: "LAP-TAGIHAN/NASW"
    },
    cards: {
      title: "DAFTAR IDENTITAS SISWA PER KELAS",
      sheet: "Siswa per Kelas",
      file: `NASW-Daftar-Siswa-Per-Kelas-${dateStamp}`,
      code: "LAP-KELAS/NASW"
    }
  };

  const meta = titleMap[mode];
  const totalDue = students.reduce((acc, s) => acc + s.totalDueIDR, 0);
  const totalPaid = students.reduce((acc, s) => acc + s.paidAmountIDR, 0);
  const totalRemaining = students.reduce(
    (acc, s) => acc + Math.max(0, s.totalDueIDR - s.paidAmountIDR),
    0
  );
  const paidCount = students.filter((s) => s.paymentStatus === "PAID").length;
  const unpaidCount = students.length - paidCount;

  return {
    fileNameBase: meta.file,
    sheetName: meta.sheet,
    documentTitle: meta.title,
    documentSubtitle: filterDescription || "Seluruh Kelas & Status",
    reportCode: `${meta.code}/${dateStamp.slice(0, 7)}`,
    printedByName,
    printedByRole,
    orientation: "landscape",
    summaryCards: [
      { label: "Jumlah Siswa", value: `${students.length} siswa`, tone: "accent" },
      { label: "Total Tagihan Awal", value: formatIDR(totalDue), tone: "neutral" },
      { label: "Sudah Terbayar", value: formatIDR(totalPaid), tone: "success" },
      { label: "Sisa Tagihan", value: formatIDR(totalRemaining), tone: totalRemaining > 0 ? "danger" : "success" },
      { label: "Status Lunas / Belum", value: `${paidCount} Lunas • ${unpaidCount} Belum`, tone: unpaidCount > 0 ? "warning" : "success" }
    ],
    columns: [
      { key: "no", header: "No", type: "index", width: 6 },
      { key: "studentCode", header: "Kode Siswa", type: "code", width: 15 },
      { key: "fullName", header: "Nama Lengkap", type: "text", width: 22 },
      { key: "className", header: "Kelas", type: "text", width: 16 },
      { key: "enrollment", header: "Tgl Masuk & SPP", type: "date", width: 16 },
      { key: "membership", header: "Keaktifan", type: "status", width: 13 },
      { key: "guardianPhone", header: "Orang Tua / WhatsApp", type: "text", width: 23 },
      { key: "uniform", header: "Seragam", type: "status", width: 16 },
      { key: "scholarship", header: "Beasiswa", type: "text", width: 15 },
      { key: "totalDueIDR", header: "Tagihan Awal", type: "currency", width: 16, sumInFooter: true },
      { key: "paidAmountIDR", header: "Terbayar", type: "currency", width: 16, sumInFooter: true },
      { key: "remainingIDR", header: "Sisa Tagihan", type: "currency", width: 16, sumInFooter: true },
      { key: "paymentStatus", header: "Status Bayar", type: "status", width: 15 }
    ],
    rows: students.map((s, idx) => {
      const uniformLabel = UNIFORM_STATUS_LABELS[getStudentUniformStatus(s)];
      const uniformText = s.uniformSize ? `${uniformLabel} (${s.uniformSize})` : uniformLabel;
      const cleanPhone = formatPhoneLocal(s.phone);
      const guardianLine = [s.guardianName, cleanPhone].filter(Boolean).join(" • ");
      return {
        no: idx + 1,
        studentCode: s.studentCode,
        fullName: s.fullName,
        className: programMap.get(s.classSlug)?.shortLabel ?? programMap.get(s.classSlug)?.name ?? s.classSlug,
        enrollment: `${formatShortDateId(s.enrollmentDate)}\nSPP: ${getStudentSppStartPeriod(s)}`,
        membership: MEMBERSHIP_STATUS_LABELS[getStudentMembershipStatus(s)],
        guardianPhone: guardianLine || "-",
        uniform: uniformText,
        scholarship: s.hasScholarship
          ? `${s.scholarshipType ?? "Beasiswa"} (${s.scholarshipPercent}%)`
          : "Reguler",
        totalDueIDR: s.totalDueIDR,
        paidAmountIDR: s.paidAmountIDR,
        remainingIDR: Math.max(0, s.totalDueIDR - s.paidAmountIDR),
        paymentStatus: PAYMENT_LABELS[s.paymentStatus]
      };
    }),
    footerNote:
      "Biaya pendaftaran, seragam, dan SPP disetorkan ke rekening resmi Bank Mandiri 1850011440010 a.n. Dinta Candra Pri Ar. Konfirmasi bukti transfer melalui WhatsApp Bendahara 0895-6196-26333."
  };
}

export function buildRegistrationsReportPayload(params: {
  readonly registrations: readonly SerializedRegistration[];
  readonly programs: readonly DanceProgram[];
  readonly filterDescription?: string;
  readonly printedByName: string;
  readonly printedByRole: string;
}): AdminReportPayload {
  const { registrations, programs, filterDescription, printedByName, printedByRole } = params;
  const programMap = new Map(programs.map((p) => [p.slug, p]));
  const dateStamp = todayDateStamp();

  const pendingCount = registrations.filter((r) => r.status === "PENDING").length;
  const acceptedCount = registrations.filter((r) => r.status === "ACCEPTED").length;
  const contactedCount = registrations.filter((r) => r.status === "CONTACTED").length;

  return {
    fileNameBase: `NASW-Laporan-Pendaftar-Online-${dateStamp}`,
    sheetName: "Pendaftar Online",
    documentTitle: "LAPORAN PENDAFTAR ONLINE MASUK",
    documentSubtitle: filterDescription || "Seluruh Status Pendaftaran",
    reportCode: `LAP-DAFTAR/NASW/${dateStamp.slice(0, 7)}`,
    printedByName,
    printedByRole,
    orientation: "landscape",
    summaryCards: [
      { label: "Total Pendaftar", value: `${registrations.length} pendaftar`, tone: "accent" },
      { label: "Menunggu Konfirmasi", value: `${pendingCount} pendaftar`, tone: pendingCount > 0 ? "warning" : "neutral" },
      { label: "Sudah Dihubungi", value: `${contactedCount} pendaftar`, tone: "neutral" },
      { label: "Resmi Diterima", value: `${acceptedCount} siswa`, tone: "success" }
    ],
    columns: [
      { key: "no", header: "No", type: "index", width: 5 },
      { key: "registrationNo", header: "No Pendaftaran", type: "code", width: 20 },
      { key: "createdAt", header: "Tgl Daftar", type: "date", width: 14 },
      { key: "fullName", header: "Nama Lengkap", type: "text", width: 22 },
      { key: "programName", header: "Kelas Pilihan", type: "text", width: 18 },
      { key: "age", header: "Usia", type: "code", width: 10 },
      { key: "guardianName", header: "Orang Tua / Wali", type: "text", width: 18 },
      { key: "contact", header: "WhatsApp & Email", type: "text", width: 28 },
      { key: "status", header: "Status", type: "status", width: 14 },
      { key: "message", header: "Catatan Pendaftar", type: "text", width: 25 }
    ],
    rows: registrations.map((r, idx) => ({
      no: idx + 1,
      registrationNo: r.registrationNo,
      createdAt: formatShortDateId(r.createdAt),
      fullName: r.fullName,
      programName: programMap.get(r.programSlug)?.name ?? r.programSlug,
      age: r.age ? `${r.age} th` : "-",
      guardianName: r.guardianName || "-",
      contact: [formatPhoneLocal(r.phone), r.email].filter(Boolean).join("\n"),
      status: REGISTRATION_LABELS[r.status],
      message: r.message || "-"
    })),
    footerNote:
      "Data pendaftar diambil langsung dari formulir pendaftaran resmi website Nirwana Art Studio Wonosobo."
  };
}

export function buildSppLedgerReportPayload(params: {
  readonly period: string;
  readonly rows: readonly SppLedgerRow[];
  readonly summary: MonthlySppSummary;
  readonly programs: readonly DanceProgram[];
  readonly filterDescription?: string;
  readonly printedByName: string;
  readonly printedByRole: string;
}): AdminReportPayload {
  const { period, rows, summary, programs, filterDescription, printedByName, printedByRole } = params;
  const programMap = new Map(programs.map((p) => [p.slug, p]));
  const periodLabel = formatPeriodIndonesian(period);

  const sppStatusLabel = (row: SppLedgerRow): string => {
    if (row.status === "PAID") return "Lunas";
    if (row.status === "WAIVED") return "Bebas SPP";
    if (row.status === "PARTIAL") return row.isOverdue ? "Cicilan (Telat)" : "Cicilan";
    return row.isOverdue ? "Belum Bayar (Telat)" : "Belum Bayar";
  };

  return {
    fileNameBase: `NASW-Buku-SPP-${period}`,
    sheetName: `Buku SPP ${period}`,
    documentTitle: `LAPORAN BUKU SPP BULANAN (${periodLabel.toUpperCase()})`,
    documentSubtitle:
      filterDescription || `Periode ${periodLabel} • Jatuh Tempo Tanggal ${summary.dueDay}`,
    reportCode: `LAP-SPP/NASW/${period}`,
    printedByName,
    printedByRole,
    orientation: "landscape",
    summaryCards: [
      { label: "Total Siswa Wajib SPP", value: `${rows.length} siswa`, tone: "accent" },
      { label: "Target SPP Bulan Ini", value: formatIDR(summary.totalExpectedIDR), tone: "neutral" },
      { label: "SPP Terkumpul", value: formatIDR(summary.totalCollectedIDR), tone: "success" },
      { label: "Belum Masuk", value: formatIDR(summary.totalOutstandingIDR), tone: summary.totalOutstandingIDR > 0 ? "danger" : "success" },
      { label: "Lunas / Terlambat", value: `${summary.paidCount} Lunas • ${summary.overdueCount} Telat`, tone: summary.overdueCount > 0 ? "warning" : "success" }
    ],
    columns: [
      { key: "no", header: "No", type: "index", width: 5 },
      { key: "studentCode", header: "Kode Siswa", type: "code", width: 14 },
      { key: "fullName", header: "Nama Siswa", type: "text", width: 22 },
      { key: "className", header: "Kelas", type: "text", width: 16 },
      { key: "receiptNo", header: "No Kuitansi", type: "code", width: 20 },
      { key: "amountDueIDR", header: "Tagihan SPP", type: "currency", width: 16, sumInFooter: true },
      { key: "amountPaidIDR", header: "Terbayar", type: "currency", width: 16, sumInFooter: true },
      { key: "remainingDueIDR", header: "Sisa SPP", type: "currency", width: 16, sumInFooter: true },
      { key: "statusLabel", header: "Status SPP", type: "status", width: 18 },
      { key: "paidAt", header: "Tgl Bayar", type: "date", width: 14 },
      { key: "recordedBy", header: "Dicatat Oleh", type: "text", width: 17 }
    ],
    rows: rows.map((r, idx) => ({
      no: idx + 1,
      studentCode: r.student.studentCode,
      fullName: r.student.fullName,
      className:
        programMap.get(r.student.classSlug)?.shortLabel ??
        programMap.get(r.student.classSlug)?.name ??
        r.student.classSlug,
      receiptNo: r.receiptNo ?? "-",
      amountDueIDR: r.amountDueIDR,
      amountPaidIDR: r.amountPaidIDR,
      remainingDueIDR: r.remainingDueIDR,
      statusLabel: sppStatusLabel(r),
      paidAt: r.paidAt ? formatShortDateId(r.paidAt) : "-",
      recordedBy: r.recordedBy ?? "-"
    })),
    footerNote: `Pembayaran SPP jatuh tempo tanggal ${summary.dueDay} setiap bulan ke rekening resmi Bank Mandiri 1850011440010 a.n. Dinta Candra Pri Ar.`
  };
}

export function buildAuditReportPayload(params: {
  readonly logs: readonly AuditLogRecord[];
  readonly printedByName: string;
  readonly printedByRole: string;
}): AdminReportPayload {
  const { logs, printedByName, printedByRole } = params;
  const dateStamp = todayDateStamp();

  return {
    fileNameBase: `NASW-Log-Aktivitas-Audit-${dateStamp}`,
    sheetName: "Log Aktivitas",
    documentTitle: "LAPORAN LOG AKTIVITAS & AUDIT PENGURUS",
    documentSubtitle: `${logs.length} Catatan Aktivitas Terbaru`,
    reportCode: `LAP-AUDIT/NASW/${dateStamp.slice(0, 7)}`,
    printedByName,
    printedByRole,
    orientation: "landscape",
    columns: [
      { key: "no", header: "No", type: "index", width: 5 },
      { key: "timestamp", header: "Waktu (WIB)", type: "date", width: 19 },
      { key: "actorName", header: "Nama Pengurus", type: "text", width: 20 },
      { key: "actorRole", header: "Role", type: "code", width: 15 },
      { key: "action", header: "Aktivitas", type: "code", width: 22 },
      { key: "entityLabel", header: "Objek / Target", type: "text", width: 24 },
      { key: "summary", header: "Ringkasan Perubahan", type: "text", width: 42 }
    ],
    rows: logs.map((log, idx) => ({
      no: idx + 1,
      timestamp: formatShortDateId(log.createdAt),
      actorName: log.actorDisplayName,
      actorRole: log.actorRole,
      action: log.action,
      entityLabel: log.entityId ? `${log.entityType} (${log.entityId})` : log.entityType,
      summary: log.summary
    })),
    footerNote:
      "Log audit tercatat otomatis oleh sistem untuk transparansi pengelolaan keuangan dan data siswa Nirwana Art Studio Wonosobo."
  };
}
