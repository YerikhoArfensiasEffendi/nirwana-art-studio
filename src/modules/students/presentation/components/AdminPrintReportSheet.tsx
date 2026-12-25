"use client";

import { useEffect, useState } from "react";
import { SITE_CONFIG } from "@/config/site";
import { formatIDR } from "@/modules/students/domain/entities/student";
import {
  formatDateLongId,
  formatDateTimeWib,
  resolveStatusVisualStyle,
  type AdminReportPayload,
  type ReportColumn
} from "@/shared/utils/admin-report";

interface AdminPrintReportSheetProps {
  readonly report: AdminReportPayload;
}

function formatPrintCell(
  raw: string | number | null | undefined,
  col: ReportColumn
): string {
  if (raw === null || raw === undefined || raw === "") {
    return col.type === "currency" || col.type === "number" ? "Rp 0" : "-";
  }
  if (col.type === "currency") {
    const num = typeof raw === "number" ? raw : Number(raw);
    return Number.isFinite(num) ? formatIDR(num) : "Rp 0";
  }
  if (col.type === "number") {
    const num = typeof raw === "number" ? raw : Number(raw);
    return Number.isFinite(num) ? new Intl.NumberFormat("id-ID").format(num) : "0";
  }
  return String(raw);
}

export function AdminPrintReportSheet({ report }: AdminPrintReportSheetProps) {
  const [clientIso, setClientIso] = useState<string>(report.generatedAtIso ?? "");

  useEffect(() => {
    setClientIso(report.generatedAtIso ?? new Date().toISOString());
  }, [report.generatedAtIso]);

  const generatedTimeText = clientIso ? formatDateTimeWib(clientIso) : "-";
  const generatedDateText = clientIso ? formatDateLongId(clientIso) : "-";
  const firstSumIdx = report.columns.findIndex((c) => c.sumInFooter);

  const columnSums = report.columns.map((col) => {
    if (!col.sumInFooter) return 0;
    return report.rows.reduce((acc, row) => {
      const val = row[col.key];
      const num = typeof val === "number" ? val : Number(val);
      return acc + (Number.isFinite(num) ? num : 0);
    }, 0);
  });

  return (
    <section
      aria-label="Dokumen Cetak Resmi Nirwana Art Studio Wonosobo"
      className="hidden print:block bg-white text-slate-900 w-full"
    >
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 12mm 11mm 13mm 11mm;
          }
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .nasw-print-table {
            border-collapse: collapse;
            width: 100%;
          }
          .nasw-print-table thead {
            display: table-header-group;
          }
          .nasw-print-table tr {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .nasw-print-signature {
            page-break-inside: avoid;
            break-inside: avoid;
          }
        }
      `}</style>

      {/* OFFICIAL KOP SURAT */}
      <div className="flex items-center gap-4 pb-3 border-b-[3px] border-double border-[#7F101D]">
        <img
          src={SITE_CONFIG.logoPath}
          alt={SITE_CONFIG.name}
          width={68}
          height={68}
          className="w-[68px] h-[68px] object-contain shrink-0"
        />
        <div className="flex-1 text-center pr-[68px]">
          <h1 className="text-[18px] font-extrabold tracking-wide text-[#5E0A14] uppercase leading-tight">
            {SITE_CONFIG.name}
          </h1>
          <p className="text-[10px] font-bold tracking-[0.16em] text-[#8A6512] uppercase mt-0.5">
            Sanggar Seni Tari Tradisional • Karawitan • Drama &amp; Teater
          </p>
          <p className="text-[9.5px] text-slate-700 mt-1 leading-snug">
            Training Center: SLB/B Karya Bakti &ldquo;Don Bosco&rdquo;, Jl. Sambek No. 33, Wonosobo | Sekretariat: Perum Griya Nirwana Asri Blok K7, Mojotengah, Wonosobo
          </p>
          <p className="text-[9px] text-slate-600 mt-0.5">
            WA Admin 1 (Waket): {SITE_CONFIG.contacts.admin1.phoneDisplay} • WA Bendahara (Dinta): {SITE_CONFIG.contacts.admin2.phoneDisplay} • IG: {SITE_CONFIG.socials.instagramHandle}
          </p>
        </div>
      </div>

      {/* DOCUMENT TITLE & IDENTITY METADATA */}
      <div className="mt-3 border border-[#E2D6C3] rounded-md overflow-hidden">
        <div className="bg-[#FBF8F3] px-4 py-2 text-center border-b border-[#E2D6C3]">
          <h2 className="text-[13px] font-extrabold tracking-wide text-[#5E0A14] uppercase">
            {report.documentTitle}
          </h2>
        </div>
        <div className="bg-slate-50 px-4 py-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[9.5px] text-slate-700">
          <div>
            <span className="text-slate-500">Dicetak Oleh: </span>
            <strong className="text-slate-900">
              {report.printedByName ?? "Pengurus NASW"} ({report.printedByRole ?? "Admin"})
            </strong>
            {report.reportCode ? (
              <span className="ml-3 text-slate-500">Kode: {report.reportCode}</span>
            ) : null}
          </div>
          <div className="text-right">
            <span className="text-slate-500">Tanggal Cetak: </span>
            <strong className="text-slate-900">{generatedTimeText}</strong>
          </div>
          <div>
            <span className="text-slate-500">Cakupan Data: </span>
            <span>
              {report.documentSubtitle ?? "Seluruh Data"} ({report.rows.length} baris)
            </span>
          </div>
          <div className="text-right">
            <span className="text-slate-500">Rekening Resmi: </span>
            <strong className="text-[#5E0A14]">
              {SITE_CONFIG.paymentAccount.bankName} {SITE_CONFIG.paymentAccount.accountNumber} a.n.{" "}
              {SITE_CONFIG.paymentAccount.accountHolder}
            </strong>
          </div>
        </div>
        {report.summaryCards && report.summaryCards.length > 0 && (
          <div className="bg-[#FDF2F3] border-t border-[#E5B8BE] px-4 py-1.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[9.5px] font-bold text-[#5E0A14]">
            {report.summaryCards.map((card) => (
              <span key={card.label}>
                <span className="font-semibold text-slate-600">{card.label}: </span>
                <span>{card.value}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* STYLED BORDERED TABLE */}
      <div className="mt-3">
        <table className="nasw-print-table text-[9px] leading-snug">
          <thead>
            <tr>
              {report.columns.map((col) => (
                <th
                  key={col.key}
                  className="bg-[#7F101D] text-white font-bold text-center px-2 py-2 border border-[#5E0A14]"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.rows.length === 0 ? (
              <tr>
                <td
                  colSpan={report.columns.length}
                  className="px-3 py-5 text-center italic text-slate-500 border border-slate-300"
                >
                  Belum ada data yang sesuai dengan filter atau periode saat ini.
                </td>
              </tr>
            ) : (
              report.rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className={rowIdx % 2 === 1 ? "bg-[#FAF7F7]" : "bg-white"}
                >
                  {report.columns.map((col) => {
                    const formatted = formatPrintCell(row[col.key], col);
                    const statusStyle =
                      col.type === "status"
                        ? resolveStatusVisualStyle(formatted)
                        : null;
                    const alignCls =
                      col.type === "currency" || col.type === "number"
                        ? "text-right tabular-nums whitespace-nowrap"
                        : col.type === "index" ||
                            col.type === "code" ||
                            col.type === "date" ||
                            col.type === "status"
                          ? "text-center"
                          : "text-left";
                    return (
                      <td
                        key={col.key}
                        className={`px-1.5 py-1.5 border border-slate-300 align-middle whitespace-pre-line ${alignCls} ${
                          col.type === "code" || col.type === "index"
                            ? "font-semibold text-slate-800"
                            : "text-slate-800"
                        } ${statusStyle ? `${statusStyle.bgClass} ${statusStyle.textClass} font-bold` : ""}`}
                      >
                        {formatted}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}

            {firstSumIdx >= 0 && report.rows.length > 0 && (
              <tr className="bg-[#FDF2F3] font-extrabold text-[#5E0A14]">
                {firstSumIdx > 0 && (
                  <td
                    colSpan={firstSumIdx}
                    className="px-2.5 py-2 text-right border-t-2 border-b-2 border-x border-[#7F101D]"
                  >
                    TOTAL KESELURUHAN ({report.rows.length} DATA)
                  </td>
                )}
                {report.columns.slice(firstSumIdx).map((col, offset) => {
                  const colIdx = firstSumIdx + offset;
                  return (
                    <td
                      key={col.key}
                      className="px-2 py-2 text-right tabular-nums whitespace-nowrap border-t-2 border-b-2 border-x border-[#7F101D]"
                    >
                      {col.sumInFooter
                        ? col.type === "currency"
                          ? formatIDR(columnSums[colIdx] ?? 0)
                          : new Intl.NumberFormat("id-ID").format(columnSums[colIdx] ?? 0)
                        : ""}
                    </td>
                  );
                })}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* FOOTNOTE & OFFICIAL DUAL SIGNATURE BLOCK */}
      {report.footerNote && (
        <p className="mt-2.5 text-[8.5px] italic text-slate-600">
          Catatan: {report.footerNote}
        </p>
      )}

      <div className="nasw-print-signature mt-6 grid grid-cols-2 gap-12 text-center text-[10px] text-slate-800">
        <div>
          <p>Mengetahui,</p>
          <p className="font-bold">Pendiri &amp; Ketua Sanggar</p>
          <div className="h-14" />
          <p className="font-extrabold underline text-[#5E0A14]">
            Waket Prasudi Puger, S.Pd.
          </p>
          <p className="text-[8.5px] text-slate-600">{SITE_CONFIG.name}</p>
        </div>
        <div>
          <p>Wonosobo, {generatedDateText}</p>
          <p className="font-bold">Bendahara / Administrasi Sanggar</p>
          <div className="h-14" />
          <p className="font-extrabold underline text-[#5E0A14]">
            {SITE_CONFIG.paymentAccount.accountHolder}
          </p>
          <p className="text-[8.5px] text-slate-600">
            Dicetak oleh: {report.printedByName ?? "Pengurus NASW"} (
            {report.printedByRole ?? "Admin"})
          </p>
        </div>
      </div>
    </section>
  );
}
