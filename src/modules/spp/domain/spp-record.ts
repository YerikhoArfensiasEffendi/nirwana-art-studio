import {
  getStudentMembershipStatus,
  getStudentSppStartPeriod,
  OFFICIAL_FEES_IDR,
  type StudentRecord
} from "@/modules/students/domain/entities/student";

export type SppStatus = "UNPAID" | "PARTIAL" | "PAID" | "WAIVED";

export const SPP_DUE_DAY = 10;

export interface MonthlySppRecord {
  readonly id: string;
  readonly studentId: string;
  readonly period: string; // YYYY-MM
  readonly amountDueIDR: number;
  readonly amountPaidIDR: number;
  readonly status: SppStatus;
  readonly receiptNo?: string | null;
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
  readonly receiptNo: string | null;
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
  readonly isOverdue: boolean;
  readonly includedInInitialBill: boolean;
  readonly receiptNo: string | null;
  readonly paidAt: string | null;
  readonly recordedBy: string | null;
  readonly notes: string | null;
}

export interface MonthlySppSummary {
  readonly period: string;
  readonly dueDay: number;
  readonly totalStudents: number;
  readonly paidCount: number;
  readonly partialCount: number;
  readonly unpaidCount: number;
  readonly overdueCount: number;
  readonly waivedCount: number;
  readonly totalExpectedIDR: number;
  readonly totalCollectedIDR: number;
  readonly totalOutstandingIDR: number;
}

export type StudentMonthCellStatus =
  | "NOT_ENROLLED"
  | "INACTIVE"
  | "FUTURE"
  | "UNPAID"
  | "OVERDUE"
  | "PARTIAL"
  | "PAID"
  | "WAIVED";

export interface StudentYearMonthCell {
  readonly period: string; // YYYY-MM
  readonly monthIndex: number; // 1..12
  readonly shortLabel: string;
  readonly status: StudentMonthCellStatus;
  readonly amountDueIDR: number;
  readonly amountPaidIDR: number;
  readonly remainingDueIDR: number;
  readonly receiptNo: string | null;
  readonly paidAt: string | null;
  readonly recordedBy: string | null;
  readonly includedInInitialBill: boolean;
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

export function isPeriodPastDue(period: string, now: Date = new Date()): boolean {
  const currentPeriod = getCurrentSppPeriod(now);
  if (period < currentPeriod) return true;
  if (period === currentPeriod && now.getDate() > SPP_DUE_DAY) return true;
  return false;
}

export function computeStudentMonthlySppDue(student: StudentRecord): number {
  const base = OFFICIAL_FEES_IDR.monthlySpp;
  if (!student.hasScholarship) return base;
  const pct = Math.min(100, Math.max(0, student.scholarshipPercent));
  return Math.max(0, Math.round((base * (100 - pct)) / 100));
}

export const MIN_SPP_YEAR = 2020;
export const MAX_SPP_YEAR = 2100;

export function resolveDefaultStudentCardYear(
  student: Pick<StudentRecord, "sppStartPeriod" | "enrollmentDate">,
  now: Date = new Date()
): number {
  const currentYear = now.getFullYear();
  const sppStartYear = Number(getStudentSppStartPeriod(student).slice(0, 4));
  const enrollYear = Number(student.enrollmentDate.slice(0, 4));
  const candidate = Math.max(
    Number.isFinite(sppStartYear) ? sppStartYear : currentYear,
    Number.isFinite(enrollYear) ? enrollYear : currentYear,
    currentYear
  );
  return Math.min(MAX_SPP_YEAR, Math.max(MIN_SPP_YEAR, candidate));
}

function isCoveredByInitialBill(student: StudentRecord, period: string): boolean {
  return (
    student.includeMonthlySpp &&
    period === getStudentSppStartPeriod(student) &&
    student.paymentStatus === "PAID"
  );
}

export function buildMonthlySppLedger(
  students: readonly StudentRecord[],
  records: readonly MonthlySppRecord[],
  period: string,
  now: Date = new Date()
): { readonly rows: SppLedgerRow[]; readonly summary: MonthlySppSummary } {
  const recordByStudent = new Map<string, MonthlySppRecord>();
  for (const r of records) {
    if (r.period === period) {
      recordByStudent.set(r.studentId, r);
    }
  }

  const currentPeriod = getCurrentSppPeriod(now);
  const pastDue = isPeriodPastDue(period, now);

  let paidCount = 0;
  let partialCount = 0;
  let unpaidCount = 0;
  let overdueCount = 0;
  let waivedCount = 0;
  let totalExpectedIDR = 0;
  let totalCollectedIDR = 0;

  const rows: SppLedgerRow[] = [];

  for (const student of students) {
    const existing = recordByStudent.get(student.id);
    const startPeriod = getStudentSppStartPeriod(student);
    const membership = getStudentMembershipStatus(student);

    // 1. Never bill a student for months BEFORE they joined (unless an explicit record exists)
    if (!existing && period < startPeriod) {
      continue;
    }

    // 2. Stop billing ON_LEAVE / INACTIVE students for new/current/future months without erasing history
    if (!existing && membership !== "ACTIVE" && period >= currentPeriod) {
      continue;
    }

    const defaultDue = computeStudentMonthlySppDue(student);
    const coveredByInitial = !existing && isCoveredByInitialBill(student, period);

    const amountDueIDR = existing ? existing.amountDueIDR : defaultDue;
    const status: SppStatus = existing
      ? existing.status
      : amountDueIDR === 0
        ? "WAIVED"
        : coveredByInitial
          ? "PAID"
          : "UNPAID";

    const amountPaidIDR = existing
      ? Math.min(amountDueIDR, Math.max(0, existing.amountPaidIDR))
      : status === "PAID"
        ? amountDueIDR
        : 0;

    const remainingDueIDR =
      status === "PAID" || status === "WAIVED"
        ? 0
        : Math.max(0, amountDueIDR - amountPaidIDR);

    const isOverdue = (status === "UNPAID" || status === "PARTIAL") && pastDue;

    if (status === "PAID") paidCount += 1;
    else if (status === "PARTIAL") partialCount += 1;
    else if (status === "WAIVED") waivedCount += 1;
    else unpaidCount += 1;

    if (isOverdue) overdueCount += 1;

    if (status !== "WAIVED") {
      totalExpectedIDR += amountDueIDR;
      totalCollectedIDR += status === "PAID" ? amountDueIDR : amountPaidIDR;
    }

    rows.push({
      student,
      period,
      amountDueIDR,
      amountPaidIDR: status === "PAID" ? amountDueIDR : amountPaidIDR,
      remainingDueIDR,
      status,
      isOverdue,
      includedInInitialBill: coveredByInitial,
      receiptNo: existing?.receiptNo ?? (coveredByInitial ? (student.receiptNo ?? null) : null),
      paidAt: existing?.paidAt ?? (coveredByInitial ? student.enrollmentDate : null),
      recordedBy: existing?.recordedBy ?? (coveredByInitial ? "Tagihan Awal" : null),
      notes: existing?.notes ?? (coveredByInitial ? "Termasuk dalam Tagihan Awal" : null)
    });
  }

  return {
    rows,
    summary: {
      period,
      dueDay: SPP_DUE_DAY,
      totalStudents: rows.length,
      paidCount,
      partialCount,
      unpaidCount,
      overdueCount,
      waivedCount,
      totalExpectedIDR,
      totalCollectedIDR,
      totalOutstandingIDR: Math.max(0, totalExpectedIDR - totalCollectedIDR)
    }
  };
}

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des"
] as const;

export function buildStudentYearSppMatrix(
  student: StudentRecord,
  records: readonly MonthlySppRecord[],
  year: number,
  now: Date = new Date()
): StudentYearMonthCell[] {
  const byPeriod = new Map<string, MonthlySppRecord>();
  for (const r of records) {
    byPeriod.set(r.period, r);
  }

  const startPeriod = getStudentSppStartPeriod(student);
  const currentPeriod = getCurrentSppPeriod(now);
  const membership = getStudentMembershipStatus(student);
  const defaultDue = computeStudentMonthlySppDue(student);

  return SHORT_MONTHS_ID.map((shortLabel, idx) => {
    const monthIndex = idx + 1;
    const period = `${year}-${String(monthIndex).padStart(2, "0")}`;
    const existing = byPeriod.get(period);
    const coveredByInitial = !existing && isCoveredByInitialBill(student, period);

    if (!existing && period < startPeriod) {
      return {
        period,
        monthIndex,
        shortLabel,
        status: "NOT_ENROLLED",
        amountDueIDR: 0,
        amountPaidIDR: 0,
        remainingDueIDR: 0,
        receiptNo: null,
        paidAt: null,
        recordedBy: null,
        includedInInitialBill: false
      };
    }

    if (!existing && membership !== "ACTIVE" && period >= currentPeriod) {
      return {
        period,
        monthIndex,
        shortLabel,
        status: "INACTIVE",
        amountDueIDR: 0,
        amountPaidIDR: 0,
        remainingDueIDR: 0,
        receiptNo: null,
        paidAt: null,
        recordedBy: null,
        includedInInitialBill: false
      };
    }

    const amountDueIDR = existing ? existing.amountDueIDR : defaultDue;
    const rawStatus: SppStatus = existing
      ? existing.status
      : amountDueIDR === 0
        ? "WAIVED"
        : coveredByInitial
          ? "PAID"
          : "UNPAID";

    const amountPaidIDR = existing
      ? Math.min(amountDueIDR, Math.max(0, existing.amountPaidIDR))
      : rawStatus === "PAID"
        ? amountDueIDR
        : 0;

    const remainingDueIDR =
      rawStatus === "PAID" || rawStatus === "WAIVED"
        ? 0
        : Math.max(0, amountDueIDR - amountPaidIDR);

    let cellStatus: StudentMonthCellStatus;
    if (rawStatus === "PAID") cellStatus = "PAID";
    else if (rawStatus === "WAIVED") cellStatus = "WAIVED";
    else if (rawStatus === "PARTIAL") cellStatus = "PARTIAL";
    else if (period > currentPeriod) cellStatus = "FUTURE";
    else if (isPeriodPastDue(period, now)) cellStatus = "OVERDUE";
    else cellStatus = "UNPAID";

    return {
      period,
      monthIndex,
      shortLabel,
      status: cellStatus,
      amountDueIDR,
      amountPaidIDR,
      remainingDueIDR,
      receiptNo: existing?.receiptNo ?? (coveredByInitial ? (student.receiptNo ?? null) : null),
      paidAt: existing?.paidAt ?? (coveredByInitial ? student.enrollmentDate : null),
      recordedBy: existing?.recordedBy ?? (coveredByInitial ? "Tagihan Awal" : null),
      includedInInitialBill: coveredByInitial
    };
  });
}
