export type ReportColumnType =
  | "index"
  | "text"
  | "code"
  | "date"
  | "currency"
  | "status"
  | "number";

export interface ReportColumn {
  readonly key: string;
  readonly header: string;
  readonly type: ReportColumnType;
  readonly width: number;
  readonly sumInFooter?: boolean;
}

export interface ReportSummaryCard {
  readonly label: string;
  readonly value: string;
  readonly tone?: "neutral" | "success" | "danger" | "warning" | "accent";
}

export type ReportCellValue = string | number | null | undefined;

export interface AdminReportPayload {
  readonly fileNameBase: string;
  readonly sheetName: string;
  readonly documentTitle: string;
  readonly documentSubtitle?: string;
  readonly reportCode?: string;
  readonly printedByName?: string;
  readonly printedByRole?: string;
  readonly generatedAtIso?: string;
  readonly orientation?: "landscape" | "portrait";
  readonly summaryCards?: readonly ReportSummaryCard[];
  readonly columns: readonly ReportColumn[];
  readonly rows: readonly Record<string, ReportCellValue>[];
  readonly footerNote?: string;
}

export function formatDateTimeWib(isoDate?: string): string {
  const dt = isoDate ? new Date(isoDate) : new Date();
  const safeDate = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(safeDate);
  return `${formatted} WIB`;
}

export function formatDateLongId(isoDate?: string): string {
  const dt = isoDate ? new Date(isoDate) : new Date();
  const safeDate = Number.isNaN(dt.getTime()) ? new Date() : dt;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(safeDate);
}

export function formatShortDateId(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length !== 3) return isoDate;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(dt);
}

export function sanitizeExcelFileName(base: string): string {
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return cleaned || "Laporan-Nirwana-Art-Studio";
}

export function sanitizeSheetName(name: string): string {
  const cleaned = name
    .replace(/[\\/?*[\]:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 31);
  return cleaned || "Laporan";
}

export interface StatusVisualStyle {
  readonly fillHex: string;
  readonly textHex: string;
  readonly bgClass: string;
  readonly textClass: string;
}

export function resolveStatusVisualStyle(raw: string): StatusVisualStyle | null {
  const norm = raw.trim().toUpperCase();
  if (!norm || norm === "-") return null;

  if (
    norm.includes("LUNAS") && !norm.includes("BELUM") ||
    norm === "PAID" ||
    norm === "DITERIMA" ||
    norm === "ACCEPTED" ||
    norm === "AKTIF" ||
    norm.startsWith("SUDAH AMBIL") ||
    norm.startsWith("SUDAH DIAMBIL")
  ) {
    return {
      fillHex: "FFDCFCE7",
      textHex: "FF166534",
      bgClass: "bg-emerald-50 border-emerald-200",
      textClass: "text-emerald-800"
    };
  }

  if (
    norm.includes("CICILAN") ||
    norm === "PARTIAL" ||
    norm.includes("MENUNGGU") ||
    norm === "PENDING" ||
    norm === "CUTI" ||
    norm === "PROSES" ||
    norm.includes("DIHUBUNGI") ||
    norm === "CONTACTED" ||
    norm.startsWith("SUDAH PESAN")
  ) {
    return {
      fillHex: "FFFEF3C7",
      textHex: "FF92400E",
      bgClass: "bg-amber-50 border-amber-200",
      textClass: "text-amber-800"
    };
  }

  if (
    norm.includes("BELUM") ||
    norm === "UNPAID" ||
    norm.includes("TELAT") ||
    norm.includes("TERLAMBAT") ||
    norm === "DITOLAK" ||
    norm === "REJECTED" ||
    norm === "NONAKTIF"
  ) {
    return {
      fillHex: "FFFEE2E2",
      textHex: "FF991B1B",
      bgClass: "bg-rose-50 border-rose-200",
      textClass: "text-rose-800"
    };
  }

  if (
    norm.includes("BEBAS SPP") ||
    norm === "WAIVED" ||
    norm.includes("BEASISWA")
  ) {
    return {
      fillHex: "FFDBEAFE",
      textHex: "FF1E40AF",
      bgClass: "bg-blue-50 border-blue-200",
      textClass: "text-blue-800"
    };
  }

  return null;
}

export async function downloadAdminExcelReport(
  payload: AdminReportPayload
): Promise<{ ok: boolean; fileName?: string; error?: string; unauthorized?: boolean }> {
  const res = await fetch("/api/admin/export/excel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (res.status === 401) {
    return { ok: false, unauthorized: true, error: "Sesi login admin berakhir." };
  }

  if (!res.ok) {
    let message = "Gagal membuat dokumen Excel.";
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData.error) message = errData.error;
    } catch {
      // Ignore parse failure
    }
    return { ok: false, error: message };
  }

  const blob = await res.blob();
  const safeName = `${sanitizeExcelFileName(payload.fileNameBase)}.xlsx`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return { ok: true, fileName: safeName };
}
