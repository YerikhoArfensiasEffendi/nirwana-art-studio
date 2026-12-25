"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { DanceProgram } from "@/modules/programs";
import type {
  MonthlySppSummary,
  SppLedgerRow,
  SppStatus
} from "@/modules/spp/domain/spp-record";
import type { ReceiptModalData } from "@/modules/spp/presentation/components/PaymentReceiptModal";
import {
  formatIDR,
  generateReceiptNumber,
  type StudentRecord
} from "@/modules/students/domain/entities/student";
import { AdminSlidePager, useSlidePagination } from "@/shared/components/AdminSlidePager";
import { downloadAdminExcelReport } from "@/shared/utils/admin-report";
import { buildSppLedgerReportPayload } from "@/shared/utils/admin-report-builders";
import {
  buildSppReminderWaLink,
  formatPeriodIndonesian
} from "@/shared/utils/whatsapp-templates";

export interface SppExportSnapshot {
  readonly period: string;
  readonly rows: readonly SppLedgerRow[];
  readonly summary: MonthlySppSummary;
  readonly filterDescription: string;
}

interface SppLedgerPanelProps {
  readonly initialPeriod: string;
  readonly initialRows: readonly SppLedgerRow[];
  readonly initialSummary: MonthlySppSummary;
  readonly programs: readonly DanceProgram[];
  readonly canManageFinance: boolean;
  readonly printedByName?: string;
  readonly printedByRole?: string;
  readonly onUnauthorized: () => void;
  readonly onToast: (message: string, variant?: "info" | "error") => void;
  readonly onOpenReceipt: (receipt: ReceiptModalData) => void;
  readonly onSelectStudent?: (student: StudentRecord) => void;
  readonly onSummaryChange?: (summary: MonthlySppSummary) => void;
  readonly onLedgerSnapshotChange?: (snapshot: SppExportSnapshot) => void;
  readonly onAuditMutated?: () => void;
}

function shiftPeriod(period: string, deltaMonths: number): string {
  const [yStr, mStr] = period.split("-");
  const dt = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
}

function getSppBadge(
  status: SppStatus,
  isOverdue: boolean
): { label: string; className: string } {
  if (status === "PAID") {
    return { label: "Lunas", className: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (status === "PARTIAL") {
    return {
      label: isOverdue ? "Cicilan (Jatuh Tempo)" : "Cicilan",
      className: isOverdue
        ? "bg-red-50 text-red-700 border-red-300"
        : "bg-amber-50 text-amber-800 border-amber-200"
    };
  }
  if (status === "WAIVED") {
    return { label: "Beasiswa 100%", className: "bg-sky-50 text-sky-700 border-sky-200" };
  }
  if (isOverdue) {
    return { label: "Jatuh Tempo", className: "bg-red-600 text-white border-red-600" };
  }
  return { label: "Belum Bayar", className: "bg-red-50 text-red-700 border-red-200" };
}

export function SppLedgerPanel({
  initialPeriod,
  initialRows,
  initialSummary,
  programs,
  canManageFinance,
  printedByName = "Pengurus NASW",
  printedByRole = "Admin",
  onUnauthorized,
  onToast,
  onOpenReceipt,
  onSelectStudent,
  onSummaryChange,
  onLedgerSnapshotChange,
  onAuditMutated
}: SppLedgerPanelProps) {
  const [period, setPeriod] = useState(initialPeriod);
  const [rows, setRows] = useState<SppLedgerRow[]>([...initialRows]);
  const [summary, setSummary] = useState<MonthlySppSummary>(initialSummary);
  const [loading, setLoading] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OVERDUE" | SppStatus>("ALL");

  const programMap = useMemo(() => {
    const map = new Map<string, DanceProgram>();
    for (const p of programs) map.set(p.slug, p);
    return map;
  }, [programs]);

  const loadPeriod = useCallback(
    async (targetPeriod: string) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/spp?period=${encodeURIComponent(targetPeriod)}`, {
          cache: "no-store"
        });
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        const data = (await res.json()) as {
          rows?: SppLedgerRow[];
          summary?: MonthlySppSummary;
          error?: string;
        };
        if (!res.ok || !Array.isArray(data.rows) || !data.summary) {
          onToast(data.error ?? "Gagal memuat buku SPP bulan tersebut.", "error");
          return;
        }
        setPeriod(targetPeriod);
        setRows(data.rows);
        setSummary(data.summary);
        onSummaryChange?.(data.summary);
      } catch {
        onToast("Gangguan jaringan saat memuat buku SPP bulanan.", "error");
      } finally {
        setLoading(false);
      }
    },
    [onUnauthorized, onToast, onSummaryChange]
  );

  const recordPayment = async (
    row: SppLedgerRow,
    status: SppStatus,
    amountPaidIDR?: number
  ) => {
    setBusyStudentId(row.student.id);
    try {
      const res = await fetch("/api/spp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: row.student.id,
          period,
          status,
          ...(amountPaidIDR !== undefined ? { amountPaidIDR } : {})
        })
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        rows?: SppLedgerRow[];
        summary?: MonthlySppSummary;
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.rows) || !data.summary) {
        onToast(data.error ?? "Gagal mencatat pembayaran SPP.", "error");
        return;
      }
      setRows(data.rows);
      setSummary(data.summary);
      onSummaryChange?.(data.summary);
      onToast(
        `SPP ${formatPeriodIndonesian(period)} — ${row.student.fullName} dicatat ${getSppBadge(status, false).label}.`
      );
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat menyimpan catatan SPP.", "error");
    } finally {
      setBusyStudentId(null);
    }
  };

  const handlePartialPrompt = (row: SppLedgerRow) => {
    const raw = window.prompt(
      `Masukkan nominal SPP yang dibayar ${row.student.fullName} untuk ${formatPeriodIndonesian(period)} (Tagihan: ${formatIDR(row.amountDueIDR)}):`,
      String(row.amountPaidIDR > 0 ? row.amountPaidIDR : Math.round(row.amountDueIDR / 2))
    );
    if (raw === null) return;
    const numeric = Number(raw.replace(/[^\d]/g, ""));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      onToast("Nominal cicilan harus berupa angka lebih dari 0.", "error");
      return;
    }
    void recordPayment(row, "PARTIAL", numeric);
  };

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (classFilter !== "ALL" && r.student.classSlug !== classFilter) return false;
      if (statusFilter === "OVERDUE" && !r.isOverdue) return false;
      if (statusFilter !== "ALL" && statusFilter !== "OVERDUE" && r.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [rows, classFilter, statusFilter]);

  const sppPager = useSlidePagination(filteredRows, 7);

  const handleOpenRowReceipt = (row: SppLedgerRow) => {
    const progName = programMap.get(row.student.classSlug)?.name ?? row.student.classSlug;
    onOpenReceipt({
      receiptNo:
        row.receiptNo ?? generateReceiptNumber("SPP", period, row.student.studentCode),
      issuedDate: row.paidAt ?? new Date().toISOString(),
      studentName: row.student.fullName,
      studentCode: row.student.studentCode,
      programName: progName,
      phone: row.student.phone,
      guardianName: row.student.guardianName,
      itemLabel: `SPP Bulan ${formatPeriodIndonesian(period)}`,
      items: [
        {
          label: `Iuran SPP Bulanan — ${formatPeriodIndonesian(period)}`,
          amountIDR: row.amountDueIDR
        }
      ],
      totalDueIDR: row.amountDueIDR,
      amountPaidIDR: row.amountPaidIDR,
      statusLabel:
        row.status === "PAID"
          ? "LUNAS"
          : row.status === "PARTIAL"
            ? "CICILAN"
            : "BELUM BAYAR",
      recordedBy: row.recordedBy ?? "Bendahara NASW",
      notes: row.notes
    });
  };

  const filterDescription = useMemo(() => {
    const parts = [
      `Periode ${formatPeriodIndonesian(period)} • Jatuh Tempo Tgl ${summary.dueDay}`
    ];
    if (classFilter !== "ALL") {
      parts.push(`Kelas: ${programMap.get(classFilter)?.name ?? classFilter}`);
    }
    if (statusFilter !== "ALL") {
      parts.push(
        `Status: ${statusFilter === "OVERDUE" ? "Jatuh Tempo" : getSppBadge(statusFilter, false).label}`
      );
    }
    return parts.join(" • ");
  }, [period, summary.dueDay, classFilter, statusFilter, programMap]);

  useEffect(() => {
    onLedgerSnapshotChange?.({
      period,
      rows: filteredRows,
      summary,
      filterDescription
    });
  }, [period, filteredRows, summary, filterDescription, onLedgerSnapshotChange]);

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      const payload = buildSppLedgerReportPayload({
        period,
        rows: filteredRows,
        summary,
        programs,
        filterDescription,
        printedByName,
        printedByRole
      });
      const result = await downloadAdminExcelReport(payload);
      if (result.unauthorized) {
        onUnauthorized();
        return;
      }
      if (!result.ok) {
        onToast(result.error ?? "Gagal mengekspor Excel SPP.", "error");
        return;
      }
      onToast(
        `Buku SPP ${formatPeriodIndonesian(period)} (${result.fileName}) ber-Kop Surat siap cetak berhasil diunduh.`
      );
    } catch {
      onToast("Gangguan jaringan saat membuat file Excel SPP.", "error");
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Period Selector Bar */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7F101D]">
            PERIODE BUKU SPP • JATUH TEMPO TGL {summary.dueDay}
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#2D1216] mt-0.5">
            {formatPeriodIndonesian(period)}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Otomatis menampilkan siswa aktif sesuai bulan mulai SPP (bebas dobel hitung).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadPeriod(shiftPeriod(period, -1))}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D] disabled:opacity-50"
          >
            ← Bulan Lalu
          </button>
          <input
            type="month"
            aria-label="Pilih periode bulan SPP"
            value={period}
            onChange={(e) => {
              if (e.target.value) void loadPeriod(e.target.value);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#7F101D]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadPeriod(shiftPeriod(period, 1))}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D] disabled:opacity-50"
          >
            Bulan Depan →
          </button>
          <button
            type="button"
            disabled={exportingExcel}
            onClick={() => void handleExportExcel()}
            title="Unduh Buku SPP format Excel (.xlsx) rapi ber-Kop Surat siap print"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDF2F3] text-[#7F101D] hover:bg-[#7F101D] hover:text-white px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-60"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 4h10a2 2 0 012 2v4H5V6a2 2 0 012-2z" />
            </svg>
            <span>{exportingExcel ? "Menyiapkan Excel..." : "Export Excel SPP"}</span>
          </button>
        </div>
      </div>

      {/* Monthly Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white p-4 border border-slate-100">
          <p className="text-[11px] text-slate-600 font-semibold">Target SPP Bulan Ini</p>
          <p className="text-base sm:text-lg font-extrabold text-[#2D1216] mt-0.5 tabular-nums">
            {formatIDR(summary.totalExpectedIDR)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 border border-slate-100">
          <p className="text-[11px] text-slate-600 font-semibold">Terkumpul</p>
          <p className="text-base sm:text-lg font-extrabold text-emerald-700 mt-0.5 tabular-nums">
            {formatIDR(summary.totalCollectedIDR)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 border border-slate-100">
          <p className="text-[11px] text-slate-600 font-semibold">Belum Masuk</p>
          <p className="text-base sm:text-lg font-extrabold text-[#7F101D] mt-0.5 tabular-nums">
            {formatIDR(summary.totalOutstandingIDR)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 border border-slate-100">
          <p className="text-[11px] text-slate-600 font-semibold">Jatuh Tempo &amp; Lunas</p>
          <p className="text-xs font-bold text-slate-700 mt-1 tabular-nums">
            <span className="text-emerald-700">{summary.paidCount} lunas</span> •{" "}
            <span className="text-red-700">{summary.overdueCount} jatuh tempo</span>
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter kelas SPP"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
        >
          <option value="ALL">Semua Kelas ({rows.length})</option>
          {programs.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter status SPP"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "ALL" | "OVERDUE" | SppStatus)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
        >
          <option value="ALL">Semua Status ({rows.length})</option>
          <option value="OVERDUE">Jatuh Tempo ({summary.overdueCount})</option>
          <option value="UNPAID">Belum Bayar ({summary.unpaidCount})</option>
          <option value="PARTIAL">Cicilan ({summary.partialCount})</option>
          <option value="PAID">Lunas ({summary.paidCount})</option>
          <option value="WAIVED">Beasiswa 100% ({summary.waivedCount})</option>
        </select>

        {!canManageFinance && (
          <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
            Mode Baca — pencatatan pembayaran hanya untuk Super Admin / Bendahara
          </span>
        )}
      </div>

      {/* Monthly SPP Table (Max-Height Capped + Slide Pagination) */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="max-h-[440px] overflow-y-auto overflow-x-auto overscroll-contain">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[840px]">
            <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_0_rgba(241,245,249,1)]">
              <tr className="text-slate-600 text-xs">
                <th className="py-3.5 pl-5 pr-3 font-semibold">Siswa &amp; Kelas</th>
                <th className="py-3.5 px-3 font-semibold text-right">SPP Bulan Ini</th>
                <th className="py-3.5 px-3 font-semibold">Status</th>
                <th className="py-3.5 px-3 font-semibold">Pencatat &amp; Kuitansi</th>
                <th className="py-3.5 pl-3 pr-5 font-semibold text-right">Layanan &amp; Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-500">
                    Memuat buku SPP {formatPeriodIndonesian(period)}...
                  </td>
                </tr>
              ) : sppPager.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-6 text-center text-sm text-slate-600">
                    Belum ada tagihan SPP aktif untuk periode {formatPeriodIndonesian(period)}.
                  </td>
                </tr>
              ) : (
                sppPager.pageItems.map((row) => {
                const badge = getSppBadge(row.status, row.isOverdue);
                const prog = programMap.get(row.student.classSlug);
                const progName = prog?.name ?? row.student.classSlug;
                const isBusy = busyStudentId === row.student.id;
                const reminderWa = buildSppReminderWaLink({
                  student: row.student,
                  programName: progName,
                  period,
                  remainingDueIDR: row.remainingDueIDR,
                  isOverdue: row.isOverdue
                });

                return (
                  <tr key={row.student.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 align-top">
                      <button
                        type="button"
                        onClick={() => onSelectStudent?.(row.student)}
                        className="text-left group"
                      >
                        <p className="font-bold text-[#2D1216] group-hover:text-[#7F101D] group-hover:underline">
                          {row.student.fullName}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {row.student.studentCode} • {progName}
                        </p>
                      </button>
                    </td>
                    <td className="py-3.5 px-3 align-top text-right whitespace-nowrap tabular-nums">
                      <p className="font-extrabold text-[#2D1216]">{formatIDR(row.amountDueIDR)}</p>
                      {row.status === "PARTIAL" && (
                        <p className="text-[11px] text-amber-700 mt-0.5">
                          Masuk {formatIDR(row.amountPaidIDR)} • Sisa {formatIDR(row.remainingDueIDR)}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {row.includedInInitialBill && (
                        <p className="text-[10px] text-emerald-700 mt-1">
                          Termasuk di Tagihan Awal
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 align-top text-xs text-slate-600">
                      {row.recordedBy ? (
                        <>
                          <p className="font-semibold text-slate-800">{row.recordedBy}</p>
                          {row.receiptNo && (
                            <p className="text-[10px] font-mono text-slate-500">{row.receiptNo}</p>
                          )}
                        </>
                      ) : (
                        <span className="text-slate-400">Belum dicatat</span>
                      )}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {canManageFinance && row.amountDueIDR > 0 && row.status !== "PAID" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void recordPayment(row, "PAID")}
                            className="px-2.5 py-1 rounded-lg bg-[#7F101D] hover:bg-[#5E0A14] text-white text-[11px] font-bold disabled:opacity-40 transition-colors"
                          >
                            Lunas
                          </button>
                        )}
                        {canManageFinance &&
                          row.amountDueIDR > 0 &&
                          row.status !== "WAIVED" &&
                          !row.includedInInitialBill && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handlePartialPrompt(row)}
                              className="px-2.5 py-1 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 text-[11px] font-semibold disabled:opacity-40"
                            >
                              Cicil
                            </button>
                          )}
                        {(row.status === "PAID" || row.status === "PARTIAL") && (
                          <button
                            type="button"
                            onClick={() => handleOpenRowReceipt(row)}
                            className="px-2.5 py-1 rounded-lg bg-[#FDF2F3] text-[#7F101D] hover:bg-[#7F101D] hover:text-white text-[11px] font-bold transition-colors"
                          >
                            Kuitansi
                          </button>
                        )}
                        {(row.status === "UNPAID" || row.status === "PARTIAL") &&
                          row.remainingDueIDR > 0 && (
                            <a
                              href={reminderWa}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors"
                            >
                              Tagih WA ↗
                            </a>
                          )}
                        {canManageFinance &&
                          row.status !== "UNPAID" &&
                          row.amountDueIDR > 0 &&
                          !row.includedInInitialBill && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void recordPayment(row, "UNPAID")}
                              className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px] font-semibold disabled:opacity-40"
                            >
                              Reset
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>
        {!loading && (
          <AdminSlidePager
            currentPage={sppPager.currentPage}
            totalPages={sppPager.totalPages}
            totalItems={sppPager.totalItems}
            startNumber={sppPager.startNumber}
            endNumber={sppPager.endNumber}
            itemLabel="tagihan SPP"
            onPageChange={sppPager.setPage}
          />
        )}
      </div>
    </div>
  );
}
