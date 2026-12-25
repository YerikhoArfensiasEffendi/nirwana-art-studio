import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { SITE_CONFIG } from "@/config/site";
import {
  formatDateLongId,
  formatDateTimeWib,
  resolveStatusVisualStyle,
  sanitizeSheetName,
  type AdminReportPayload,
  type ReportCellValue,
  type ReportColumn
} from "@/shared/utils/admin-report";

const COLORS = {
  maroonDark: "FF5E0A14",
  maroonPrimary: "FF7F101D",
  maroonLight: "FFFDF2F3",
  maroonBorder: "FFE5B8BE",
  goldAccent: "FF8A6512",
  ivoryBg: "FFFBF8F3",
  ivoryBorder: "FFE2D6C3",
  slateInk: "FF1E293B",
  slateMuted: "FF475569",
  slateSoftBg: "FFF8FAFC",
  zebraBg: "FFFAF7F7",
  borderThin: "FFCBD5E1",
  white: "FFFFFFFF"
} as const;

const FONT_NAME = "Calibri";

function columnIndexToLetter(colIdx1Based: number): string {
  let n = colIdx1Based;
  let letters = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function sanitizeFormulaString(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

function normalizeCellValue(
  raw: ReportCellValue,
  type: ReportColumn["type"]
): string | number {
  if (raw === null || raw === undefined || raw === "") {
    return type === "currency" || type === "number" ? 0 : "-";
  }
  if (type === "currency" || type === "number" || type === "index") {
    const num = typeof raw === "number" ? raw : Number(raw);
    return Number.isFinite(num) ? num : 0;
  }
  return sanitizeFormulaString(String(raw));
}

function estimateRowHeight(
  rowObj: Record<string, ReportCellValue>,
  columns: readonly ReportColumn[]
): number {
  let maxLines = 1;
  for (const col of columns) {
    const raw = rowObj[col.key];
    if (raw === null || raw === undefined) continue;
    const str = String(raw);
    const explicitLines = str.split("\n");
    let colLines = 0;
    const effectiveWidth = Math.max(8, col.width - 2);
    for (const part of explicitLines) {
      colLines += Math.max(1, Math.ceil(part.length / effectiveWidth));
    }
    if (colLines > maxLines) maxLines = colLines;
  }
  return Math.max(22, Math.min(84, maxLines * 14.5 + 8));
}

function loadStudioLogoBuffer(): Buffer | null {
  try {
    const logoPath = path.join(
      process.cwd(),
      "public",
      "images",
      "sanggar",
      "logo-nirwana.png"
    );
    if (fs.existsSync(logoPath)) {
      return fs.readFileSync(logoPath);
    }
  } catch {
    // Graceful fallback without logo if file is unavailable
  }
  return null;
}

export async function generateAdminExcelBuffer(
  payload: AdminReportPayload
): Promise<Buffer> {
  const columns = payload.columns;
  const colCount = Math.max(columns.length, 4);
  const generatedAtIso = payload.generatedAtIso ?? new Date().toISOString();
  const printedByName = payload.printedByName || "Pengurus NASW";
  const printedByRole = payload.printedByRole || "Admin";
  const orientation = payload.orientation ?? "landscape";

  const workbook = new ExcelJS.Workbook();
  workbook.creator = SITE_CONFIG.name;
  workbook.lastModifiedBy = printedByName;
  workbook.company = SITE_CONFIG.name;
  workbook.title = payload.documentTitle;
  workbook.subject = `${payload.documentTitle} — ${SITE_CONFIG.name}`;
  workbook.created = new Date(generatedAtIso);
  workbook.modified = new Date(generatedAtIso);

  const sheet = workbook.addWorksheet(sanitizeSheetName(payload.sheetName), {
    properties: {
      defaultRowHeight: 21
    },
    pageSetup: {
      paperSize: 9, // A4
      orientation,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      verticalCentered: false,
      margins: {
        left: 0.45,
        right: 0.45,
        top: 0.5,
        bottom: 0.55,
        header: 0.22,
        footer: 0.25
      }
    },
    headerFooter: {
      oddFooter: `&L&8${SITE_CONFIG.name} • Dokumen Resmi Pengurus&R&8Halaman &P dari &N`
    }
  });

  // Configure column widths
  columns.forEach((col, index) => {
    sheet.getColumn(index + 1).width = col.width;
  });

  const totalCharWidth = columns.reduce((acc, c) => acc + c.width, 0);
  const kopStartCol = totalCharWidth < 110 && colCount >= 5 ? 2 : 1;

  // =========================================================================
  // 1. OFFICIAL KOP SURAT (LETTERHEAD) — ROWS 1 TO 4
  // =========================================================================
  const logoBuffer = loadStudioLogoBuffer();
  if (logoBuffer) {
    const logoId = workbook.addImage({
      base64: `data:image/png;base64,${logoBuffer.toString("base64")}`,
      extension: "png"
    });
    sheet.addImage(logoId, {
      tl: { col: 0.3, row: 0.14 },
      ext: { width: 82, height: 82 },
      editAs: "oneCell"
    });
  }

  sheet.mergeCells(1, kopStartCol, 1, colCount);
  const kopRow1 = sheet.getRow(1);
  kopRow1.height = 26;
  const kopTitleCell = sheet.getCell(1, kopStartCol);
  kopTitleCell.value = SITE_CONFIG.name.toUpperCase();
  kopTitleCell.font = {
    name: FONT_NAME,
    size: 16,
    bold: true,
    color: { argb: COLORS.maroonDark }
  };
  kopTitleCell.alignment = { horizontal: "center", vertical: "middle" };

  sheet.mergeCells(2, kopStartCol, 2, colCount);
  const kopRow2 = sheet.getRow(2);
  kopRow2.height = 17;
  const kopSubCell = sheet.getCell(2, kopStartCol);
  kopSubCell.value =
    "SANGGAR SENI TARI TRADISIONAL  •  KARAWITAN  •  DRAMA & TEATER";
  kopSubCell.font = {
    name: FONT_NAME,
    size: 9.5,
    bold: true,
    color: { argb: COLORS.goldAccent }
  };
  kopSubCell.alignment = { horizontal: "center", vertical: "middle" };

  sheet.mergeCells(3, kopStartCol, 3, colCount);
  const kopRow3 = sheet.getRow(3);
  kopRow3.height = 16;
  const kopAddrCell = sheet.getCell(3, kopStartCol);
  kopAddrCell.value =
    'Training Center: SLB/B Karya Bakti "Don Bosco", Jl. Sambek No. 33, Wonosobo  |  Sekretariat: Perum Griya Nirwana Asri Blok K7, Mojotengah, Wonosobo';
  kopAddrCell.font = {
    name: FONT_NAME,
    size: 8.5,
    color: { argb: COLORS.slateInk }
  };
  kopAddrCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };

  sheet.mergeCells(4, kopStartCol, 4, colCount);
  const kopRow4 = sheet.getRow(4);
  kopRow4.height = 18;
  const kopContactCell = sheet.getCell(4, kopStartCol);
  kopContactCell.value = `WA Admin 1 (Waket): ${SITE_CONFIG.contacts.admin1.phoneDisplay}  •  WA Bendahara (Dinta): ${SITE_CONFIG.contacts.admin2.phoneDisplay}  •  IG: ${SITE_CONFIG.socials.instagramHandle}`;
  kopContactCell.font = {
    name: FONT_NAME,
    size: 8.5,
    color: { argb: COLORS.slateMuted }
  };
  kopContactCell.alignment = { horizontal: "center", vertical: "middle" };

  // Official double maroon divider across entire Kop Surat width
  for (let c = 1; c <= colCount; c++) {
    sheet.getCell(4, c).border = {
      bottom: { style: "double", color: { argb: COLORS.maroonPrimary } }
    };
  }

  // Row 5: subtle breathing space
  sheet.getRow(5).height = 8;

  // =========================================================================
  // 2. DOCUMENT TITLE & IDENTITY METADATA STRIP
  // =========================================================================
  let currentRow = 6;

  sheet.mergeCells(currentRow, 1, currentRow, colCount);
  const titleRow = sheet.getRow(currentRow);
  titleRow.height = 24;
  const docTitleCell = sheet.getCell(currentRow, 1);
  docTitleCell.value = payload.documentTitle.toUpperCase();
  docTitleCell.font = {
    name: FONT_NAME,
    size: 12,
    bold: true,
    color: { argb: COLORS.maroonDark }
  };
  docTitleCell.alignment = { horizontal: "center", vertical: "middle" };
  for (let c = 1; c <= colCount; c++) {
    const cell = sheet.getCell(currentRow, c);
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.ivoryBg }
    };
    cell.border = {
      top: { style: "thin", color: { argb: COLORS.ivoryBorder } },
      bottom: { style: "thin", color: { argb: COLORS.ivoryBorder } },
      left: c === 1 ? { style: "thin", color: { argb: COLORS.ivoryBorder } } : undefined,
      right: c === colCount ? { style: "thin", color: { argb: COLORS.ivoryBorder } } : undefined
    };
  }
  currentRow++;

  const midCol = Math.max(2, Math.floor(colCount / 2));

  // Metadata Row 1: Printed By | Printed Timestamp
  sheet.mergeCells(currentRow, 1, currentRow, midCol);
  sheet.mergeCells(currentRow, midCol + 1, currentRow, colCount);
  const metaRow1 = sheet.getRow(currentRow);
  metaRow1.height = 18;
  const metaLeft1 = sheet.getCell(currentRow, 1);
  metaLeft1.value = `Dicetak Oleh: ${printedByName} (${printedByRole})${payload.reportCode ? `   •   Kode Dokumen: ${payload.reportCode}` : ""}`;
  metaLeft1.font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateInk } };
  metaLeft1.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

  const metaRight1 = sheet.getCell(currentRow, midCol + 1);
  metaRight1.value = `Tanggal Cetak: ${formatDateTimeWib(generatedAtIso)}`;
  metaRight1.font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateInk } };
  metaRight1.alignment = { horizontal: "right", vertical: "middle", indent: 1 };

  for (let c = 1; c <= colCount; c++) {
    const cell = sheet.getCell(currentRow, c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.slateSoftBg } };
    cell.border = {
      bottom: { style: "hair", color: { argb: COLORS.borderThin } },
      left: c === 1 ? { style: "thin", color: { argb: COLORS.borderThin } } : undefined,
      right: c === colCount ? { style: "thin", color: { argb: COLORS.borderThin } } : undefined
    };
  }
  currentRow++;

  // Metadata Row 2: Active Filter / Scope | Official Bank Account
  sheet.mergeCells(currentRow, 1, currentRow, midCol);
  sheet.mergeCells(currentRow, midCol + 1, currentRow, colCount);
  const metaRow2 = sheet.getRow(currentRow);
  metaRow2.height = 18;
  const metaLeft2 = sheet.getCell(currentRow, 1);
  metaLeft2.value = `Cakupan Data: ${payload.documentSubtitle ?? "Seluruh Data"} (${payload.rows.length} baris)`;
  metaLeft2.font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateMuted } };
  metaLeft2.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

  const metaRight2 = sheet.getCell(currentRow, midCol + 1);
  metaRight2.value = `Rekening Resmi: ${SITE_CONFIG.paymentAccount.bankName} ${SITE_CONFIG.paymentAccount.accountNumber} a.n. ${SITE_CONFIG.paymentAccount.accountHolder}`;
  metaRight2.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.maroonDark } };
  metaRight2.alignment = { horizontal: "right", vertical: "middle", indent: 1 };

  for (let c = 1; c <= colCount; c++) {
    const cell = sheet.getCell(currentRow, c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.slateSoftBg } };
    cell.border = {
      bottom: { style: "thin", color: { argb: COLORS.borderThin } },
      left: c === 1 ? { style: "thin", color: { argb: COLORS.borderThin } } : undefined,
      right: c === colCount ? { style: "thin", color: { argb: COLORS.borderThin } } : undefined
    };
  }
  currentRow++;

  // Optional Executive Summary Bar
  if (payload.summaryCards && payload.summaryCards.length > 0) {
    sheet.mergeCells(currentRow, 1, currentRow, colCount);
    const summaryRow = sheet.getRow(currentRow);
    summaryRow.height = 22;
    const summaryCell = sheet.getCell(currentRow, 1);
    summaryCell.value = payload.summaryCards
      .map((card) => `${card.label}: ${card.value}`)
      .join("    |    ");
    summaryCell.font = {
      name: FONT_NAME,
      size: 9.5,
      bold: true,
      color: { argb: COLORS.maroonDark }
    };
    summaryCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    for (let c = 1; c <= colCount; c++) {
      const cell = sheet.getCell(currentRow, c);
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: COLORS.maroonLight }
      };
      cell.border = {
        top: { style: "thin", color: { argb: COLORS.maroonBorder } },
        bottom: { style: "thin", color: { argb: COLORS.maroonBorder } },
        left: c === 1 ? { style: "thin", color: { argb: COLORS.maroonBorder } } : undefined,
        right: c === colCount ? { style: "thin", color: { argb: COLORS.maroonBorder } } : undefined
      };
    }
    currentRow++;
  }

  // Spacer row before table
  sheet.getRow(currentRow).height = 8;
  currentRow++;

  // =========================================================================
  // 3. STYLED DATA TABLE HEADER
  // =========================================================================
  const headerRowIdx = currentRow;
  const headerRow = sheet.getRow(headerRowIdx);
  headerRow.height = 28;

  columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = {
      name: FONT_NAME,
      size: 9.5,
      bold: true,
      color: { argb: COLORS.white }
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.maroonPrimary }
    };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true
    };
    cell.border = {
      top: { style: "medium", color: { argb: COLORS.maroonDark } },
      bottom: { style: "medium", color: { argb: COLORS.maroonDark } },
      left: { style: "thin", color: { argb: "FF9E3340" } },
      right: { style: "thin", color: { argb: "FF9E3340" } }
    };
  });

  // Repeat header row on every printed page + freeze header + hide raw canvas gridlines for clean print paper look
  sheet.pageSetup.printTitlesRow = `${headerRowIdx}:${headerRowIdx}`;
  sheet.views = [{ state: "frozen", ySplit: headerRowIdx, showGridLines: false }];

  currentRow++;
  const dataStartRowIdx = currentRow;

  // =========================================================================
  // 4. DATA ROWS (WITH ZEBRA STRIPES, BORDERS, CURRENCY & STATUS BADGES)
  // =========================================================================
  if (payload.rows.length === 0) {
    sheet.mergeCells(currentRow, 1, currentRow, colCount);
    const emptyRow = sheet.getRow(currentRow);
    emptyRow.height = 28;
    const emptyCell = sheet.getCell(currentRow, 1);
    emptyCell.value = "Belum ada data yang sesuai dengan filter atau periode saat ini.";
    emptyCell.font = {
      name: FONT_NAME,
      size: 9.5,
      italic: true,
      color: { argb: COLORS.slateMuted }
    };
    emptyCell.alignment = { horizontal: "center", vertical: "middle" };
    for (let c = 1; c <= colCount; c++) {
      sheet.getCell(currentRow, c).border = {
        top: { style: "thin", color: { argb: COLORS.borderThin } },
        bottom: { style: "thin", color: { argb: COLORS.borderThin } },
        left: { style: "thin", color: { argb: COLORS.borderThin } },
        right: { style: "thin", color: { argb: COLORS.borderThin } }
      };
    }
    currentRow++;
  } else {
    payload.rows.forEach((rowObj, rowIdx) => {
      const excelRow = sheet.getRow(currentRow);
      excelRow.height = estimateRowHeight(rowObj, columns);
      const isZebra = rowIdx % 2 === 1;

      columns.forEach((col, colIdx) => {
        const cell = excelRow.getCell(colIdx + 1);
        const value = normalizeCellValue(rowObj[col.key], col.type);
        cell.value = value;

        const baseFill = isZebra ? COLORS.zebraBg : COLORS.white;
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: baseFill }
        };
        cell.font = {
          name: FONT_NAME,
          size: 9.5,
          bold: col.type === "code" || col.type === "index",
          color: { argb: COLORS.slateInk }
        };
        cell.border = {
          top: { style: "thin", color: { argb: COLORS.borderThin } },
          bottom: { style: "thin", color: { argb: COLORS.borderThin } },
          left: { style: "thin", color: { argb: COLORS.borderThin } },
          right: { style: "thin", color: { argb: COLORS.borderThin } }
        };

        if (col.type === "currency") {
          cell.numFmt = '"Rp "#,##0';
          cell.alignment = { horizontal: "right", vertical: "middle" };
        } else if (col.type === "number") {
          cell.numFmt = "#,##0";
          cell.alignment = { horizontal: "right", vertical: "middle" };
        } else if (col.type === "index" || col.type === "code" || col.type === "date") {
          cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        } else if (col.type === "status") {
          cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
          const statusStyle = resolveStatusVisualStyle(String(value));
          if (statusStyle) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: statusStyle.fillHex }
            };
            cell.font = {
              name: FONT_NAME,
              size: 9,
              bold: true,
              color: { argb: statusStyle.textHex }
            };
          }
        } else {
          cell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
        }
      });

      currentRow++;
    });
  }

  const dataEndRowIdx = currentRow - 1;

  // =========================================================================
  // 5. GRAND TOTAL ROW (REAL EXCEL =SUM(...) FORMULAS)
  // =========================================================================
  const firstSumColIdx = columns.findIndex((c) => c.sumInFooter);
  if (firstSumColIdx >= 0 && payload.rows.length > 0) {
    const totalRow = sheet.getRow(currentRow);
    totalRow.height = 24;

    if (firstSumColIdx > 0) {
      sheet.mergeCells(currentRow, 1, currentRow, firstSumColIdx);
      const labelCell = sheet.getCell(currentRow, 1);
      labelCell.value = `TOTAL KESELURUHAN (${payload.rows.length} DATA)`;
      labelCell.alignment = { horizontal: "right", vertical: "middle", indent: 1 };
    }

    columns.forEach((col, colIdx) => {
      const cell = totalRow.getCell(colIdx + 1);
      if (col.sumInFooter) {
        const colLetter = columnIndexToLetter(colIdx + 1);
        cell.value = {
          formula: `SUM(${colLetter}${dataStartRowIdx}:${colLetter}${dataEndRowIdx})`
        };
        cell.numFmt = col.type === "currency" ? '"Rp "#,##0' : "#,##0";
        cell.alignment = { horizontal: "right", vertical: "middle" };
      } else if (colIdx >= firstSumColIdx) {
        cell.value = "";
        cell.alignment = { horizontal: "center", vertical: "middle" };
      }

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: COLORS.maroonLight }
      };
      cell.font = {
        name: FONT_NAME,
        size: 10,
        bold: true,
        color: { argb: COLORS.maroonDark }
      };
      cell.border = {
        top: { style: "double", color: { argb: COLORS.maroonPrimary } },
        bottom: { style: "medium", color: { argb: COLORS.maroonPrimary } },
        left: { style: "thin", color: { argb: COLORS.maroonBorder } },
        right: { style: "thin", color: { argb: COLORS.maroonBorder } }
      };
    });

    currentRow++;
  }

  // =========================================================================
  // 6. OFFICIAL FOOTNOTE & DUAL SIGNATURE BLOCK (SIAP PRINT & CEK)
  // =========================================================================
  if (payload.footerNote) {
    sheet.getRow(currentRow).height = 8;
    currentRow++;

    sheet.mergeCells(currentRow, 1, currentRow, colCount);
    const noteRow = sheet.getRow(currentRow);
    noteRow.height = 22;
    const noteCell = sheet.getCell(currentRow, 1);
    noteCell.value = `Catatan: ${payload.footerNote}`;
    noteCell.font = {
      name: FONT_NAME,
      size: 8.5,
      italic: true,
      color: { argb: COLORS.slateMuted }
    };
    noteCell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
    currentRow++;
  }

  // Breathing room before signature block
  sheet.getRow(currentRow).height = 14;
  currentRow++;

  const leftSigStart = 1;
  const leftSigEnd = Math.max(2, Math.min(4, Math.floor(colCount / 2)));
  const rightSigStart = Math.max(leftSigEnd + 1, colCount - Math.min(3, Math.floor(colCount / 2)) + 1);
  const rightSigEnd = colCount;

  const sigLines: readonly [string, string, { bold?: boolean; underline?: boolean; height?: number }][] = [
    ["Mengetahui,", `Wonosobo, ${formatDateLongId(generatedAtIso)}`, { height: 18 }],
    ["Pendiri & Ketua Sanggar", "Bendahara / Administrasi Sanggar", { bold: true, height: 18 }],
    ["", "", { height: 22 }],
    ["", "", { height: 22 }],
    ["Waket Prasudi Puger, S.Pd.", SITE_CONFIG.paymentAccount.accountHolder, { bold: true, underline: true, height: 19 }],
    [SITE_CONFIG.name, `Dicetak oleh: ${printedByName} (${printedByRole})`, { height: 16 }]
  ];

  for (const [leftText, rightText, style] of sigLines) {
    sheet.mergeCells(currentRow, leftSigStart, currentRow, leftSigEnd);
    sheet.mergeCells(currentRow, rightSigStart, currentRow, rightSigEnd);
    const r = sheet.getRow(currentRow);
    r.height = style.height ?? 18;

    const lCell = sheet.getCell(currentRow, leftSigStart);
    lCell.value = leftText;
    lCell.font = {
      name: FONT_NAME,
      size: style.underline ? 10 : 9,
      bold: Boolean(style.bold),
      underline: Boolean(style.underline),
      color: { argb: style.underline ? COLORS.maroonDark : COLORS.slateInk }
    };
    lCell.alignment = { horizontal: "center", vertical: "middle" };

    const rCell = sheet.getCell(currentRow, rightSigStart);
    rCell.value = rightText;
    rCell.font = {
      name: FONT_NAME,
      size: style.underline ? 10 : 9,
      bold: Boolean(style.bold),
      underline: Boolean(style.underline),
      color: { argb: style.underline ? COLORS.maroonDark : COLORS.slateInk }
    };
    rCell.alignment = { horizontal: "center", vertical: "middle" };

    currentRow++;
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
