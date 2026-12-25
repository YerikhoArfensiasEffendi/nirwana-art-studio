"use client";

import { useEffect } from "react";
import { SITE_CONFIG } from "@/config/site";
import { formatIDR } from "@/modules/students/domain/entities/student";
import { buildPaymentReceiptWaLink } from "@/shared/utils/whatsapp-templates";

export interface ReceiptModalData {
  readonly receiptNo: string;
  readonly issuedDate: string;
  readonly studentName: string;
  readonly studentCode: string;
  readonly programName: string;
  readonly phone: string;
  readonly guardianName: string | null;
  readonly itemLabel: string;
  readonly items: readonly { readonly label: string; readonly amountIDR: number }[];
  readonly discountIDR?: number;
  readonly totalDueIDR: number;
  readonly amountPaidIDR: number;
  readonly statusLabel: string;
  readonly recordedBy: string;
  readonly notes?: string | null;
}

interface PaymentReceiptModalProps {
  readonly receipt: ReceiptModalData | null;
  readonly onClose: () => void;
}

export function PaymentReceiptModal({ receipt, onClose }: PaymentReceiptModalProps) {
  useEffect(() => {
    if (!receipt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [receipt, onClose]);

  if (!receipt) return null;

  const remaining = Math.max(0, receipt.totalDueIDR - receipt.amountPaidIDR);
  const waHref = buildPaymentReceiptWaLink({
    phone: receipt.phone,
    guardianName: receipt.guardianName,
    studentName: receipt.studentName,
    studentCode: receipt.studentCode,
    programName: receipt.programName,
    receiptNo: receipt.receiptNo,
    itemLabel: receipt.itemLabel,
    amountPaidIDR: receipt.amountPaidIDR,
    statusLabel: receipt.statusLabel,
    recordedBy: receipt.recordedBy
  });

  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(new Date(receipt.issuedDate));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:backdrop-blur-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-0 print:max-w-none">
        {/* Official Letterhead */}
        <div
          className="px-6 py-5 text-white flex items-center justify-between gap-4"
          style={{
            background: "linear-gradient(125deg, #4D0610 0%, #7F101D 60%, #9E1A2A 100%)"
          }}
        >
          <div className="flex items-center gap-3.5">
            <img
              src={SITE_CONFIG.logoPath}
              alt={SITE_CONFIG.name}
              width={48}
              height={48}
              className="w-12 h-12 object-contain bg-white/10 rounded-xl p-1"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F5C542]">
                KUITANSI PEMBAYARAN RESMI
              </p>
              <h2 id="receipt-modal-title" className="text-base sm:text-lg font-extrabold leading-tight">
                {SITE_CONFIG.name}
              </h2>
              <p className="text-[11px] text-rose-100/90 mt-0.5">
                Training Center Don Bosco Wonosobo • {SITE_CONFIG.contacts.admin2.phoneDisplay}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kuitansi"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-sm print:hidden"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs sm:text-sm text-slate-800">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Diterima Dari
              </p>
              <p className="text-base font-extrabold text-[#2D1216]">{receipt.studentName}</p>
              <p className="text-xs text-slate-600">
                {receipt.studentCode} • {receipt.programName}
              </p>
              {receipt.guardianName && (
                <p className="text-xs text-slate-600">Wali: {receipt.guardianName}</p>
              )}
            </div>

            <div className="sm:text-right space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Nomor Kuitansi
              </p>
              <p className="font-mono font-bold text-[#7F101D]">{receipt.receiptNo}</p>
              <p className="text-xs text-slate-600">{formattedDate}</p>
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                  remaining === 0
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : "bg-amber-50 text-amber-800 border-amber-300"
                }`}
              >
                {receipt.statusLabel}
              </span>
            </div>
          </div>

          {/* Line items */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Rincian Pembayaran — {receipt.itemLabel}
            </p>
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
              {receipt.items.map((item) => (
                <div
                  key={item.label}
                  className="px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm"
                >
                  <span className="text-slate-700">{item.label}</span>
                  <span className="font-semibold tabular-nums">{formatIDR(item.amountIDR)}</span>
                </div>
              ))}
              {receipt.discountIDR && receipt.discountIDR > 0 ? (
                <div className="px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm text-emerald-700 bg-emerald-50/40">
                  <span>Potongan Beasiswa / Keringanan</span>
                  <span className="font-bold tabular-nums">- {formatIDR(receipt.discountIDR)}</span>
                </div>
              ) : null}
              <div className="px-4 py-3 flex items-center justify-between bg-slate-50 font-bold">
                <span>Total Tagihan</span>
                <span className="tabular-nums">{formatIDR(receipt.totalDueIDR)}</span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between bg-[#FDF2F3] text-[#7F101D] font-extrabold text-sm sm:text-base">
                <span>Nominal Dibayarkan</span>
                <span className="tabular-nums">{formatIDR(receipt.amountPaidIDR)}</span>
              </div>
              {remaining > 0 && (
                <div className="px-4 py-2.5 flex items-center justify-between text-xs font-bold text-amber-800 bg-amber-50/60">
                  <span>Sisa Tagihan</span>
                  <span className="tabular-nums">{formatIDR(remaining)}</span>
                </div>
              )}
            </div>
          </div>

          {receipt.notes && (
            <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-100">
              <strong>Catatan:</strong> {receipt.notes}
            </p>
          )}

          {/* Official digital stamp */}
          <div className="pt-3 border-t border-slate-200 flex items-end justify-between gap-4 text-xs text-slate-600">
            <div>
              <p className="font-semibold text-slate-800">Disahkan secara digital</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Portal Administrasi Resmi {SITE_CONFIG.name}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500">Bendahara / Pencatat</p>
              <p className="font-extrabold text-[#2D1216] mt-1">{receipt.recordedBy}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5 print:hidden">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 transition-colors"
            >
              <span>Kirim Bukti via WhatsApp ↗</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] text-white text-xs font-bold px-4 py-2.5 transition-colors"
            >
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold px-4 py-2.5"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
