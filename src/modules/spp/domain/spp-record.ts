import {
  OFFICIAL_FEES_IDR,
  type StudentRecord
} from "@/modules/students/domain/entities/student";

export type SppStatus = "UNPAID" | "PARTIAL" | "PAID" | "WAIVED";

export interface MonthlySppRecord {
  readonly id: string;
  readonly studentId: string;
  readonly period: string; // YYYY-MM
  readonly amountDueIDR: number;
  readonly amountPaidIDR: number;
  readonly status: SppStatus;
  readonly paidAt: string | null;
  readonly recordedBy: string;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface UpsertSppData {
  readonly studentId: string;
  readonly period: string;
  readonly amountDueIDR: number;
  readonly amountPaidIDR: number;
  readonly status: SppStatus;
  readonly paidAt: string | null;
  readonly recordedBy: string;
  readonly notes: string | null;
}

export interface SppLedgerRow {
  readonly student: StudentRecord;
  readonly period: string;
  readonly amountDueIDR: number;
  readonly amountPaidIDR: number;
  readonly remainingDueIDR: number;
  readonly status: SppStatus;
  readonly paidAt: string | null;
  readonly recordedBy: string | null;
  readonly notes: string | null;
}

export interface MonthlySppSummary {
  readonly period: string;
  readonly totalStudents: number;
  readonly paidCount: number;
  readonly partialCount: number;
  readonly unpaidCount: number;
  readonly waivedCount: number;
  readonly totalExpectedIDR: number;
  readonly totalCollectedIDR: number;
  readonly totalOutstandingIDR: number;
}

export interface SppRepository {
  listByPeriod(period: string): Promise<MonthlySppRecord[]>;
  listByStudent(studentId: string): Promise<MonthlySppRecord[]>;
  upsert(data: UpsertSppData): Promise<MonthlySppRecord>;
  removeByStudent(studentId: string): Promise<void>;
}

export function isValidSppPeriod(period: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
}

export function getCurrentSppPeriod(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function computeStudentMonthlySppDue(student: StudentRecord): number {
  if (!student.includeMonthlySpp) return 0;
  const base = OFFICIAL_FEES_IDR.monthlySpp;
  if (!student.hasScholarship) return base;
  const pct = Math.min(100, Math.max(0, student.scholarshipPercent));
  return Math.max(0, Math.round((base * (100 - pct)) / 100));
}

export function buildMonthlySppLedger(
  students: readonly StudentRecord[],
  records: readonly MonthlySppRecord[],
  period: string
): { readonly rows: SppLedgerRow[]; readonly summary: MonthlySppSummary } {
  const recordByStudent = new Map<string, MonthlySppRecord>();
  for (const r of records) {
    if (r.period === period) {
      recordByStudent.set(r.studentId, r);
    }
  }

  let paidCount = 0;
  let partialCount = 0;
  let unpaidCount = 0;
  let waivedCount = 0;
  let totalExpectedIDR = 0;
  let totalCollectedIDR = 0;

  const rows: SppLedgerRow[] = students.map((student) => {
    const existing = recordByStudent.get(student.id);
    const defaultDue = computeStudentMonthlySppDue(student);

    const amountDueIDR = existing ? existing.amountDueIDR : defaultDue;
    const status: SppStatus = existing
      ? existing.status
      : amountDueIDR === 0
        ? "WAIVED"
        : "UNPAID";
    const amountPaidIDR = existing
      ? Math.min(amountDueIDR, Math.max(0, existing.amountPaidIDR))
      : 0;
    const remainingDueIDR =
      status === "PAID" || status === "WAIVED"
        ? 0
        : Math.max(0, amountDueIDR - amountPaidIDR);

    if (status === "PAID") paidCount += 1;
    else if (status === "PARTIAL") partialCount += 1;
    else if (status === "WAIVED") waivedCount += 1;
    else unpaidCount += 1;

    if (status !== "WAIVED") {
      totalExpectedIDR += amountDueIDR;
      totalCollectedIDR += status === "PAID" ? amountDueIDR : amountPaidIDR;
    }

    return {
      student,
      period,
      amountDueIDR,
      amountPaidIDR: status === "PAID" ? amountDueIDR : amountPaidIDR,
      remainingDueIDR,
      status,
      paidAt: existing?.paidAt ?? null,
      recordedBy: existing?.recordedBy ?? null,
      notes: existing?.notes ?? null
    };
  });

  return {
    rows,
    summary: {
      period,
      totalStudents: students.length,
      paidCount,
      partialCount,
      unpaidCount,
      waivedCount,
      totalExpectedIDR,
      totalCollectedIDR,
      totalOutstandingIDR: Math.max(0, totalExpectedIDR - totalCollectedIDR)
    }
  };
}
