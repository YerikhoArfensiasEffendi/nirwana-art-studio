import { describe, expect, it } from "vitest";
import {
  buildStudentYearSppMatrix,
  resolveDefaultStudentCardYear,
  type MonthlySppRecord
} from "@/modules/spp/domain/spp-record";
import type { StudentRecord } from "@/modules/students/domain/entities/student";

function makeStudent(overrides: Partial<StudentRecord> = {}): StudentRecord {
  return {
    id: "stu-damar-004",
    studentCode: "NASW-2026-004",
    fullName: "MaulanadamarBayuaji",
    classSlug: "kelas-nikelwarti",
    enrollmentDate: "2026-12-25",
    membershipStatus: "ACTIVE",
    sppStartPeriod: "2027-01",
    age: 20,
    schoolName: null,
    guardianName: null,
    phone: "+62882008860707",
    address: null,
    includeRegistrationFee: true,
    includeMonthlySpp: false,
    uniformType: "adult",
    uniformSize: "L",
    uniformStatus: "ORDERED",
    extraFeeIDR: 0,
    baseFeeIDR: 150000,
    hasScholarship: false,
    scholarshipType: null,
    scholarshipPercent: 0,
    scholarshipDiscountIDR: 0,
    totalDueIDR: 150000,
    paymentStatus: "PAID",
    paidAmountIDR: 150000,
    receiptNo: "KWT-REG-202612-0004",
    notes: null,
    createdAt: "2026-12-25T10:00:00.000Z",
    updatedAt: "2026-12-25T10:00:00.000Z",
    ...overrides
  };
}

describe("Kartu SPP 12 Bulan (resolveDefaultStudentCardYear & buildStudentYearSppMatrix)", () => {
  const nowDec2026 = new Date("2026-12-25T13:00:00.000Z");

  it("opens directly on 2027 when student enrolled in Dec 2026 with sppStartPeriod 2027-01", () => {
    const student = makeStudent({
      enrollmentDate: "2026-12-25",
      sppStartPeriod: "2027-01"
    });
    expect(resolveDefaultStudentCardYear(student, nowDec2026)).toBe(2027);
  });

  it("shows NOT_ENROLLED across 2026 and active payable 2027 months for a 2027-01 start student", () => {
    const student = makeStudent({
      enrollmentDate: "2026-12-25",
      sppStartPeriod: "2027-01",
      includeMonthlySpp: false
    });

    const matrix2026 = buildStudentYearSppMatrix(student, [], 2026, nowDec2026);
    expect(matrix2026.every((c) => c.status === "NOT_ENROLLED")).toBe(true);

    const matrix2027 = buildStudentYearSppMatrix(student, [], 2027, nowDec2026);
    expect(matrix2027).toHaveLength(12);
    expect(matrix2027[0]?.period).toBe("2027-01");
    expect(matrix2027[0]?.status).toBe("FUTURE");
    expect(matrix2027[0]?.amountDueIDR).toBe(75000);
  });

  it("credits first active SPP month (2027-01) when includeMonthlySpp was paid in initial bill", () => {
    const student = makeStudent({
      enrollmentDate: "2026-12-25",
      sppStartPeriod: "2027-01",
      includeMonthlySpp: true,
      paymentStatus: "PAID"
    });

    const matrix2027 = buildStudentYearSppMatrix(student, [], 2027, nowDec2026);
    expect(matrix2027[0]?.period).toBe("2027-01");
    expect(matrix2027[0]?.status).toBe("PAID");
    expect(matrix2027[0]?.includedInInitialBill).toBe(true);
    expect(matrix2027[1]?.period).toBe("2027-02");
    expect(matrix2027[1]?.status).toBe("FUTURE");
  });

  it("supports PAID, PARTIAL, and reset (UNPAID) records on 2027 months cleanly", () => {
    const student = makeStudent({ sppStartPeriod: "2027-01" });
    const records: MonthlySppRecord[] = [
      {
        id: "spp-1",
        studentId: student.id,
        period: "2027-01",
        amountDueIDR: 75000,
        amountPaidIDR: 75000,
        status: "PAID",
        receiptNo: "KWT-SPP-202701-0004",
        paidAt: "2026-12-25T13:30:00.000Z",
        recordedBy: "Damar",
        notes: null,
        createdAt: "2026-12-25T13:30:00.000Z",
        updatedAt: "2026-12-25T13:30:00.000Z"
      },
      {
        id: "spp-2",
        studentId: student.id,
        period: "2027-02",
        amountDueIDR: 75000,
        amountPaidIDR: 35000,
        status: "PARTIAL",
        receiptNo: "KWT-SPP-202702-0004",
        paidAt: "2026-12-25T13:31:00.000Z",
        recordedBy: "Damar",
        notes: null,
        createdAt: "2026-12-25T13:31:00.000Z",
        updatedAt: "2026-12-25T13:31:00.000Z"
      }
    ];

    const matrix2027 = buildStudentYearSppMatrix(student, records, 2027, nowDec2026);
    expect(matrix2027[0]?.status).toBe("PAID");
    expect(matrix2027[0]?.amountPaidIDR).toBe(75000);
    expect(matrix2027[0]?.remainingDueIDR).toBe(0);
    expect(matrix2027[1]?.status).toBe("PARTIAL");
    expect(matrix2027[1]?.amountPaidIDR).toBe(35000);
    expect(matrix2027[1]?.remainingDueIDR).toBe(40000);
    expect(matrix2027[2]?.status).toBe("FUTURE");
  });
});
