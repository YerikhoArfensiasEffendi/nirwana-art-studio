"use client";

import { useCallback, useEffect, useState } from "react";
import type { DanceProgram } from "@/modules/programs";
import type {
  SppStatus,
  StudentMonthCellStatus,
  StudentYearMonthCell
} from "@/modules/spp/domain/spp-record";
import type { ReceiptModalData } from "@/modules/spp/presentation/components/PaymentReceiptModal";
import {
  formatIDR,
  generateReceiptNumber,
  getStudentMembershipStatus,
  getStudentSppStartPeriod,
  getStudentUniformStatus,
  MEMBERSHIP_STATUS_LABELS,
  OFFICIAL_FEES_IDR,
  UNIFORM_STATUS_LABELS,
  type StudentRecord
} from "@/modules/students/domain/entities/student";
import {
  buildInitialBillReminderWaLink,
  buildSppReminderWaLink,
  formatPeriodIndonesian
} from "@/shared/utils/whatsapp-templates";

interface StudentDetailDrawerProps {
  readonly student: StudentRecord | null;
  readonly program?: DanceProgram;
  readonly canManageFinance: boolean;
  readonly canManageStudents: boolean;
  readonly onClose: () => void;
  readonly onEditStudent: (student: StudentRecord) => void;
  readonly onOpenReceipt: (receipt: ReceiptModalData) => void;
  readonly onUnauthorized: () => void;
  readonly onToast: (message: string, variant?: "info" | "error") => void;
  readonly onDataChanged?: () => void;
}

function getCellStyle(status: StudentMonthCellStatus): {
  label: string;
  cardClass: string;
  badgeClass: string;
} {
  switch (status) {
    case "PAID":
      return {
        label: "Lunas",
        cardClass: "bg-emerald-50/70 border-emerald-200",
        badgeClass: "bg-emerald-600 text-white"
      };
    case "PARTIAL":
      return {
        label: "Cicilan",
        cardClass: "bg-amber-50/80 border-amber-200",
        badgeClass: "bg-amber-500 text-white"
      };
    case "OVERDUE":
      return {
        label: "Jatuh Tempo",
        cardClass: "bg-red-50/90 border-red-300",
        badgeClass: "bg-red-600 text-white"
      };
    case "UNPAID":
      return {
        label: "Belum Bayar",
        cardClass: "bg-rose-50/60 border-rose-200",
        badgeClass: "bg-[#7F101D] text-white"
      };
    case "WAIVED":
      return {
        label: "Beasiswa 100%",
        cardClass: "bg-sky-50/70 border-sky-200",
        badgeClass: "bg-sky-600 text-white"
      };
    case "FUTURE":
      return {
        label: "Akan Datang",
        cardClass: "bg-white border-slate-200",
        badgeClass: "bg-slate-200 text-slate-700"
      };
    case "INACTIVE":
      return {
        label: "Cuti / Nonaktif",
        cardClass: "bg-slate-50 border-slate-200 opacity-75",
        badgeClass: "bg-slate-200 text-slate-600"
      };
    default:
      return {
        label: "Belum Masuk",
        cardClass: "bg-slate-50/70 border-slate-100 opacity-60",
        badgeClass: "bg-slate-200 text-slate-500"
      };
  }
}

export function StudentDetailDrawer({
  student,
  program,
  canManageFinance,
  canManageStudents,
  onClose,
  onEditStudent,
  onOpenReceipt,
  onUnauthorized,
  onToast,
  onDataChanged
}: StudentDetailDrawerProps) {
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [months, setMonths] = useState<StudentYearMonthCell[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyPeriod, setBusyPeriod] = useState<string | null>(null);

  const loadMatrix = useCallback(
    async (studentId: string, targetYear: number) => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/spp/student/${studentId}?year=${targetYear}`,
          { cache: "no-store" }
        );
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        const data = (await res.json()) as {
          months?: StudentYearMonthCell[];
          error?: string;
        };
        if (res.ok && Array.isArray(data.months)) {
          setMonths(data.months);
        } else {
          onToast(data.error ?? "Gagal memuat kalender SPP siswa.", "error");
        }
      } catch {
        onToast("Gangguan jaringan saat memuat kartu SPP 12 bulan.", "error");
      } finally {
        setLoading(false);
      }
    },
    [onUnauthorized, onToast]
  );

  useEffect(() => {
    if (!student) return;
    const enrollYear = Number(student.enrollmentDate.slice(0, 4)) || new Date().getFullYear();
    const initialYear = Math.max(enrollYear, new Date().getFullYear());
    setYear(initialYear);
    void loadMatrix(student.id, initialYear);
  }, [student, loadMatrix]);

  useEffect(() => {
    if (!student) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  const membership = getStudentMembershipStatus(student);
  const uniformStatus = getStudentUniformStatus(student);
  const sppStart = getStudentSppStartPeriod(student);
  const programName = program?.name ?? student.classSlug;
  const remainingInitial = Math.max(0, student.totalDueIDR - student.paidAmountIDR);

  const handleSppAction = async (
    cell: StudentYearMonthCell,
    nextStatus: SppStatus,
    amountPaidIDR?: number
  ) => {
    setBusyPeriod(cell.period);
    try {
      const res = await fetch("/api/spp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.id,
          period: cell.period,
          status: nextStatus,
          ...(amountPaidIDR !== undefined ? { amountPaidIDR } : {})
        })
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onToast(data.error ?? "Gagal memperbarui SPP.", "error");
        return;
      }
      await loadMatrix(student.id, year);
      onToast(
        `SPP ${formatPeriodIndonesian(cell.period)} — ${student.fullName} diperbarui.`
      );
      onDataChanged?.();
    } catch {
      onToast("Gangguan jaringan saat menyimpan SPP.", "error");
    } finally {
      setBusyPeriod(null);
    }
  };

  const openInitialBillReceipt = () => {
    const items: { label: string; amountIDR: number }[] = [];
    if (student.includeRegistrationFee) {
      items.push({ label: "Biaya Pendaftaran Siswa Baru", amountIDR: OFFICIAL_FEES_IDR.registration });
    }
    if (student.includeMonthlySpp) {
      items.push({ label: "SPP Bulan Pertama", amountIDR: OFFICIAL_FEES_IDR.monthlySpp });
    }
    if (student.uniformType === "child") {
      items.push({
        label: `Seragam Latihan Anak${student.uniformSize ? ` (Ukuran ${student.uniformSize})` : ""}`,
        amountIDR: OFFICIAL_FEES_IDR.uniformChild
      });
    } else if (student.uniformType === "adult") {
      items.push({
        label: `Seragam Latihan Dewasa${student.uniformSize ? ` (Ukuran ${student.uniformSize})` : ""}`,
        amountIDR: OFFICIAL_FEES_IDR.uniformAdult
      });
    }
    if (student.extraFeeIDR > 0) {
      items.push({ label: "Biaya Tambahan / Perlengkapan", amountIDR: student.extraFeeIDR });
    }
    if (items.length === 0) {
      items.push({ label: "Administrasi Siswa", amountIDR: student.baseFeeIDR });
    }

    onOpenReceipt({
      receiptNo:
        student.receiptNo ??
        generateReceiptNumber("REG", student.enrollmentDate, student.studentCode),
      issuedDate: student.updatedAt,
      studentName: student.fullName,
      studentCode: student.studentCode,
      programName,
      phone: student.phone,
      guardianName: student.guardianName,
      itemLabel: "Registrasi & Perlengkapan Awal",
      items,
      discountIDR: student.scholarshipDiscountIDR,
      totalDueIDR: student.totalDueIDR,
      amountPaidIDR: student.paidAmountIDR,
      statusLabel:
        student.paymentStatus === "PAID"
          ? "LUNAS"
          : student.paymentStatus === "PARTIAL"
            ? "CICILAN"
            : "BELUM BAYAR",
      recordedBy: "Pengurus / Bendahara NASW",
      notes: student.notes
    });
  };

  const openMonthReceipt = (cell: StudentYearMonthCell) => {
    onOpenReceipt({
      receiptNo:
        cell.receiptNo ?? generateReceiptNumber("SPP", cell.period, student.studentCode),
      issuedDate: cell.paidAt ?? new Date().toISOString(),
      studentName: student.fullName,
      studentCode: student.studentCode,
      programName,
      phone: student.phone,
      guardianName: student.guardianName,
      itemLabel: `SPP Bulan ${formatPeriodIndonesian(cell.period)}`,
      items: [
        {
          label: `Iuran SPP Rutin — ${formatPeriodIndonesian(cell.period)}`,
          amountIDR: cell.amountDueIDR
        }
      ],
      totalDueIDR: cell.amountDueIDR,
      amountPaidIDR: cell.amountPaidIDR,
      statusLabel:
        cell.status === "PAID"
          ? "LUNAS"
          : cell.status === "PARTIAL"
            ? "CICILAN"
            : "BELUM BAYAR",
      recordedBy: cell.recordedBy ?? "Bendahara NASW"
    });
  };

  const overdueMonthsCount = months.filter((m) => m.status === "OVERDUE").length;
  const paidMonthsCount = months.filter((m) => m.status === "PAID" || m.status === "WAIVED").length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-drawer-title"
      className="fixed inset-0 z-[1000] flex justify-end bg-slate-950/55 backdrop-blur-sm print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl h-full bg-white shadow-2xl overflow-y-auto flex flex-col">
        {/* Drawer Header */}
        <div
          className="sticky top-0 z-10 px-6 py-5 text-white flex items-start justify-between gap-4"
          style={{
            background: "linear-gradient(125deg, #4D0610 0%, #7F101D 100%)"
          }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C542]">
                KARTU SISWA &amp; RIWAYAT SPP
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  membership === "ACTIVE"
                    ? "bg-emerald-500/25 text-emerald-100 border border-emerald-300/40"
                    : membership === "ON_LEAVE"
                      ? "bg-amber-500/25 text-amber-100 border border-amber-300/40"
                      : "bg-white/15 text-slate-200 border border-white/25"
                }`}
              >
                {MEMBERSHIP_STATUS_LABELS[membership]}
              </span>
            </div>
            <h2 id="student-drawer-title" className="text-xl font-extrabold mt-1">
              {student.fullName}
            </h2>
            <p className="text-xs text-rose-100 mt-0.5">
              {student.studentCode} • {programName} • Mulai SPP: {formatPeriodIndonesian(sppStart)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil siswa"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Quick Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
              <p className="text-[11px] text-slate-500">Status Seragam</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {UNIFORM_STATUS_LABELS[uniformStatus]}
                {student.uniformSize ? ` (${student.uniformSize})` : ""}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
              <p className="text-[11px] text-slate-500">Beasiswa</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {student.hasScholarship ? `${student.scholarshipPercent}%` : "Reguler"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
              <p className="text-[11px] text-slate-500">SPP {year} Lunas</p>
              <p className="font-bold text-emerald-700 mt-0.5">{paidMonthsCount} bulan</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
              <p className="text-[11px] text-slate-500">Jatuh Tempo ({year})</p>
              <p
                className={`font-bold mt-0.5 ${
                  overdueMonthsCount > 0 ? "text-red-700" : "text-slate-700"
                }`}
              >
                {overdueMonthsCount} bulan
              </p>
            </div>
          </div>

          {/* Initial Registration & Equipment Billing Box */}
          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Tagihan Registrasi &amp; Seragam (Sekali di Awal)
                </p>
                <p className="text-base font-extrabold text-[#2D1216] mt-0.5 tabular-nums">
                  {formatIDR(student.totalDueIDR)}{" "}
                  <span className="text-xs font-semibold text-slate-600">
                    (Masuk {formatIDR(student.paidAmountIDR)}
                    {remainingInitial > 0 ? ` • Sisa ${formatIDR(remainingInitial)}` : ""})
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(student.paymentStatus === "PAID" || student.paymentStatus === "PARTIAL") && (
                  <button
                    type="button"
                    onClick={openInitialBillReceipt}
                    className="rounded-lg bg-[#FDF2F3] text-[#7F101D] hover:bg-[#7F101D] hover:text-white px-3 py-1.5 text-xs font-bold transition-colors"
                  >
                    Kuitansi PDF
                  </button>
                )}
                {remainingInitial > 0 && (
                  <a
                    href={buildInitialBillReminderWaLink({ student, programName })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold transition-colors"
                  >
                    Tagih WA ↗
                  </a>
                )}
                {canManageStudents && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEditStudent(student);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D]"
                  >
                    Edit Biodata
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 12-Month SPP Payment Card */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#2D1216]">
                  Kartu SPP 12 Bulan ({year})
                </h3>
                <p className="text-xs text-slate-500">
                  Jatuh tempo tanggal 10 tiap bulan • otomatis mengikuti tanggal masuk &amp; status siswa
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextY = year - 1;
                    setYear(nextY);
                    void loadMatrix(student.id, nextY);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-[#7F101D]"
                >
                  ← {year - 1}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextY = year + 1;
                    setYear(nextY);
                    void loadMatrix(student.id, nextY);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-[#7F101D]"
                >
                  {year + 1} →
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Memuat kalender SPP {year}...
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {months.map((cell) => {
                  const style = getCellStyle(cell.status);
                  const isBusy = busyPeriod === cell.period;
                  const canAction =
                    canManageFinance &&
                    cell.status !== "NOT_ENROLLED" &&
                    cell.status !== "INACTIVE" &&
                    cell.amountDueIDR > 0;

                  return (
                    <div
                      key={cell.period}
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${style.cardClass}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#2D1216]">
                            {cell.shortLabel} {year}
                          </p>
                          {cell.amountDueIDR > 0 && (
                            <p className="text-[11px] font-semibold text-slate-700 tabular-nums mt-0.5">
                              {formatIDR(cell.amountDueIDR)}
                            </p>
                          )}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap ${style.badgeClass}`}
                        >
                          {style.label}
                        </span>
                      </div>

                      {cell.status === "PARTIAL" && (
                        <p className="text-[10px] font-semibold text-amber-800">
                          Masuk {formatIDR(cell.amountPaidIDR)} • Sisa {formatIDR(cell.remainingDueIDR)}
                        </p>
                      )}
                      {cell.recordedBy && (
                        <p className="text-[10px] text-slate-500 truncate">
                          Oleh: {cell.recordedBy}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-black/5">
                        {canAction && cell.status !== "PAID" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleSppAction(cell, "PAID")}
                            className="px-2 py-1 rounded-md bg-[#7F101D] hover:bg-[#5E0A14] text-white text-[10px] font-bold disabled:opacity-40"
                          >
                            Lunas
                          </button>
                        )}
                        {(cell.status === "PAID" || cell.status === "PARTIAL") && (
                          <button
                            type="button"
                            onClick={() => openMonthReceipt(cell)}
                            className="px-2 py-1 rounded-md bg-white border border-slate-200 text-[#7F101D] hover:border-[#7F101D] text-[10px] font-bold"
                          >
                            Kuitansi
                          </button>
                        )}
                        {(cell.status === "OVERDUE" ||
                          cell.status === "UNPAID" ||
                          cell.status === "PARTIAL") &&
                          cell.remainingDueIDR > 0 && (
                            <a
                              href={buildSppReminderWaLink({
                                student,
                                programName,
                                period: cell.period,
                                remainingDueIDR: cell.remainingDueIDR,
                                isOverdue: cell.status === "OVERDUE"
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold"
                            >
                              Tagih WA
                            </a>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
