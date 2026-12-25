import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { generateAdminExcelBuffer } from "@/infrastructure/export/excel-report-generator";
import { getAllPrograms } from "@/modules/programs";
import type { StudentRecord } from "@/modules/students/domain/entities/student";
import {
  buildRegistrationsReportPayload,
  buildStudentsReportPayload
} from "@/shared/utils/admin-report-builders";

describe("Branded Admin Excel (.xlsx) Report Generator", () => {
  const programs = getAllPrograms();

  const sampleStudents: StudentRecord[] = [
    {
      id: "stu-1",
      studentCode: "NASW-2026-001",
      fullName: "Nadia Putri Kirana",
      classSlug: "kelas-tawing",
      enrollmentDate: "2026-12-05",
      membershipStatus: "ACTIVE",
      sppStartPeriod: "2026-12",
      uniformStatus: "DELIVERED",
      uniformSize: "M",
      age: 8,
      schoolName: "SDN 1 Wonosobo",
      guardianName: "Ibu Rina",
      phone: "+6281234567890",
      address: "Wonosobo",
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      baseFeeIDR: 200000,
      hasScholarship: false,
      scholarshipType: null,
      scholarshipPercent: 0,
      scholarshipDiscountIDR: 0,
      totalDueIDR: 200000,
      paidAmountIDR: 200000,
      paymentStatus: "PAID",
      receiptNo: "KWT/NASW/202612/001",
      notes: "Lunas saat daftar ulang",
      createdAt: "2026-12-05T08:00:00.000Z",
      updatedAt: "2026-12-05T08:00:00.000Z"
    },
    {
      id: "stu-2",
      studentCode: "NASW-2026-002",
      fullName: "=HYPERLINK(\"http://evil\",\"Siti\")",
      classSlug: "kelas-ngrayung",
      enrollmentDate: "2026-12-10",
      membershipStatus: "ACTIVE",
      sppStartPeriod: "2026-12",
      uniformStatus: "NOT_ORDERED",
      age: 5,
      schoolName: null,
      guardianName: "Bapak Budi",
      phone: "+6285678901234",
      address: null,
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      baseFeeIDR: 200000,
      hasScholarship: true,
      scholarshipType: "Prestasi",
      scholarshipPercent: 50,
      scholarshipDiscountIDR: 100000,
      totalDueIDR: 100000,
      paidAmountIDR: 50000,
      paymentStatus: "PARTIAL",
      notes: null,
      createdAt: "2026-12-10T09:00:00.000Z",
      updatedAt: "2026-12-10T09:00:00.000Z"
    }
  ];

  it("generates a print-ready .xlsx workbook with official Kop Surat, embedded logo, A4 landscape margins, SUM formulas, and dual signature block", async () => {
    const payload = buildStudentsReportPayload({
      students: sampleStudents,
      programs,
      mode: "all",
      filterDescription: "Semua Kelas • Status: Semua",
      printedByName: "Damar",
      printedByRole: "Super Admin"
    });

    const buffer = await generateAdminExcelBuffer(payload);
    expect(buffer.byteLength).toBeGreaterThan(5000);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);

    expect(wb.worksheets).toHaveLength(1);
    const sheet = wb.worksheets[0];
    expect(sheet).toBeDefined();
    if (!sheet) throw new Error("Expected worksheet to exist");
    expect(sheet.name).toBe("Data Siswa");

    // Kop Surat & Embedded Logo
    expect(sheet.getCell(1, 1).value).toBe("NIRWANA ART STUDIO WONOSOBO");
    expect(String(sheet.getCell(4, 1).value)).toContain("0895-6196-26333");
    expect(sheet.getCell(4, 1).border?.bottom?.style).toBe("double");
    expect(sheet.getImages().length).toBe(1);

    // Print Page Setup & Margins
    expect(sheet.pageSetup.paperSize).toBe(9); // A4
    expect(sheet.pageSetup.orientation).toBe("landscape");
    expect(sheet.pageSetup.fitToPage).toBe(true);
    expect(sheet.pageSetup.fitToWidth).toBe(1);
    expect(sheet.pageSetup.fitToHeight).toBe(0);
    expect(sheet.pageSetup.horizontalCentered).toBe(true);
    expect(sheet.pageSetup.margins?.left).toBeCloseTo(0.45, 2);
    expect(sheet.pageSetup.margins?.right).toBeCloseTo(0.45, 2);
    expect(sheet.pageSetup.printTitlesRow).toMatch(/^\d+:\d+$/);

    // Locate header row, verify formula-injection neutralization, currency format, SUM row, and signatures
    let headerRowIdx = -1;
    let totalRowIdx = -1;
    let foundWaketSignature = false;
    let foundDintaSignature = false;

    sheet.eachRow((row, rowNumber) => {
      const firstVal = String(row.getCell(1).value ?? "");
      if (firstVal === "No") headerRowIdx = rowNumber;
      if (firstVal.startsWith("TOTAL KESELURUHAN")) totalRowIdx = rowNumber;
      row.eachCell((cell) => {
        const text = String(cell.value ?? "");
        if (text.includes("Waket Prasudi Puger")) foundWaketSignature = true;
        if (text.includes("Dinta Candra Pri Ar")) foundDintaSignature = true;
      });
    });

    expect(headerRowIdx).toBeGreaterThan(8);
    expect(totalRowIdx).toBe(headerRowIdx + 3);
    expect(foundWaketSignature).toBe(true);
    expect(foundDintaSignature).toBe(true);

    // Formula injection neutralized on row 2 fullName (col 3)
    const injectedNameVal = String(sheet.getCell(headerRowIdx + 2, 3).value ?? "");
    expect(injectedNameVal.startsWith("'=HYPERLINK")).toBe(true);

    // Currency SUM formula in Total Tagihan column (col 10 = J)
    const sumCellVal = sheet.getCell(totalRowIdx, 10).value as { formula?: string };
    expect(sumCellVal?.formula).toBe(`SUM(J${headerRowIdx + 1}:J${headerRowIdx + 2})`);
    expect(sheet.getCell(totalRowIdx, 10).numFmt).toBe('"Rp "#,##0');
  });

  it("handles empty registration reports gracefully without broken SUM rows", async () => {
    const payload = buildRegistrationsReportPayload({
      registrations: [],
      programs,
      printedByName: "Dinta",
      printedByRole: "Bendahara"
    });

    const buffer = await generateAdminExcelBuffer(payload);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);
    const sheet = wb.worksheets[0];
    expect(sheet).toBeDefined();
    if (!sheet) throw new Error("Expected worksheet to exist");

    let foundEmptyNotice = false;
    sheet.eachRow((row) => {
      if (String(row.getCell(1).value ?? "").includes("Belum ada data")) {
        foundEmptyNotice = true;
      }
    });
    expect(foundEmptyNotice).toBe(true);
  });
});
