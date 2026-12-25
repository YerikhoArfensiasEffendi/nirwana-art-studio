export type PaymentStatus = "UNPAID" | "PARTIAL" | "PAID";
export type UniformType = "none" | "child" | "adult";
export type MembershipStatus = "ACTIVE" | "ON_LEAVE" | "INACTIVE";
export type UniformFulfillmentStatus = "NOT_ORDERED" | "ORDERED" | "DELIVERED";

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  ACTIVE: "Aktif",
  ON_LEAVE: "Cuti Sementara",
  INACTIVE: "Nonaktif / Alumni"
};

export const UNIFORM_STATUS_LABELS: Record<UniformFulfillmentStatus, string> = {
  NOT_ORDERED: "Belum Ambil",
  ORDERED: "Sudah Pesan",
  DELIVERED: "Sudah Diambil"
};

export const OFFICIAL_FEES_IDR = {
  registration: 50000,
  monthlySpp: 75000,
  uniformChild: 80000,
  uniformAdult: 100000
} as const;

export interface BillingInput {
  readonly includeRegistrationFee: boolean;
  readonly includeMonthlySpp: boolean;
  readonly uniformType: UniformType;
  readonly extraFeeIDR: number;
  readonly hasScholarship: boolean;
  readonly scholarshipPercent: number;
  readonly customDiscountIDR?: number;
  readonly paymentStatus: PaymentStatus;
  readonly paidAmountIDR?: number;
}

export interface ComputedBilling {
  readonly baseFeeIDR: number;
  readonly scholarshipPercent: number;
  readonly scholarshipDiscountIDR: number;
  readonly totalDueIDR: number;
  readonly paidAmountIDR: number;
  readonly remainingDueIDR: number;
  readonly paymentStatus: PaymentStatus;
}

export interface StudentRecord {
  readonly id: string;
  readonly studentCode: string;
  readonly fullName: string;
  readonly classSlug: string;
  readonly enrollmentDate: string; // YYYY-MM-DD
  readonly membershipStatus?: MembershipStatus;
  readonly sppStartPeriod?: string | null; // YYYY-MM
  readonly age: number | null;
  readonly schoolName: string | null;
  readonly guardianName: string | null;
  readonly phone: string;
  readonly address: string | null;
  readonly includeRegistrationFee: boolean;
  readonly includeMonthlySpp: boolean;
  readonly uniformType: UniformType;
  readonly uniformSize?: string | null;
  readonly uniformStatus?: UniformFulfillmentStatus;
  readonly extraFeeIDR: number;
  readonly baseFeeIDR: number;
  readonly hasScholarship: boolean;
  readonly scholarshipType: string | null;
  readonly scholarshipPercent: number;
  readonly scholarshipDiscountIDR: number;
  readonly totalDueIDR: number;
  readonly paymentStatus: PaymentStatus;
  readonly paidAmountIDR: number;
  readonly receiptNo?: string | null;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateStudentData {
  readonly studentCode: string;
  readonly fullName: string;
  readonly classSlug: string;
  readonly enrollmentDate: string;
  readonly membershipStatus?: MembershipStatus;
  readonly sppStartPeriod?: string | null;
  readonly age: number | null;
  readonly schoolName: string | null;
  readonly guardianName: string | null;
  readonly phone: string;
  readonly address: string | null;
  readonly includeRegistrationFee: boolean;
  readonly includeMonthlySpp: boolean;
  readonly uniformType: UniformType;
  readonly uniformSize?: string | null;
  readonly uniformStatus?: UniformFulfillmentStatus;
  readonly extraFeeIDR: number;
  readonly baseFeeIDR: number;
  readonly hasScholarship: boolean;
  readonly scholarshipType: string | null;
  readonly scholarshipPercent: number;
  readonly scholarshipDiscountIDR: number;
  readonly totalDueIDR: number;
  readonly paymentStatus: PaymentStatus;
  readonly paidAmountIDR: number;
  readonly receiptNo?: string | null;
  readonly notes: string | null;
}

export type UpdateStudentData = Partial<Omit<CreateStudentData, "studentCode">>;

export interface StudentSummaryMetrics {
  readonly totalStudents: number;
  readonly paidCount: number;
  readonly partialCount: number;
  readonly unpaidCount: number;
  readonly scholarshipCount: number;
  readonly totalBilledIDR: number;
  readonly totalCollectedIDR: number;
  readonly totalOutstandingIDR: number;
  readonly totalScholarshipDiscountIDR: number;
}

export function calculateStudentBilling(input: BillingInput): ComputedBilling {
  const regFee = input.includeRegistrationFee ? OFFICIAL_FEES_IDR.registration : 0;
  const sppFee = input.includeMonthlySpp ? OFFICIAL_FEES_IDR.monthlySpp : 0;
  const uniformFee =
    input.uniformType === "child"
      ? OFFICIAL_FEES_IDR.uniformChild
      : input.uniformType === "adult"
        ? OFFICIAL_FEES_IDR.uniformAdult
        : 0;
  const safeExtra = Math.max(0, Math.round(input.extraFeeIDR || 0));
  const baseFeeIDR = regFee + sppFee + uniformFee + safeExtra;

  let scholarshipPercent = 0;
  let scholarshipDiscountIDR = 0;

  if (input.hasScholarship && baseFeeIDR > 0) {
    if (typeof input.customDiscountIDR === "number" && input.customDiscountIDR > 0) {
      scholarshipDiscountIDR = Math.min(baseFeeIDR, Math.round(input.customDiscountIDR));
      scholarshipPercent = Math.round((scholarshipDiscountIDR / baseFeeIDR) * 100);
    } else {
      scholarshipPercent = Math.min(100, Math.max(0, Math.round(input.scholarshipPercent)));
      scholarshipDiscountIDR = Math.round((baseFeeIDR * scholarshipPercent) / 100);
    }
  }

  const totalDueIDR = Math.max(0, baseFeeIDR - scholarshipDiscountIDR);

  let paymentStatus: PaymentStatus = input.paymentStatus;
  let paidAmountIDR = 0;

  if (totalDueIDR === 0) {
    // Nothing owed (either 100% scholarship or zero selected fees)
    paymentStatus = "PAID";
    paidAmountIDR = 0;
  } else if (paymentStatus === "PAID") {
    paidAmountIDR = totalDueIDR;
  } else if (paymentStatus === "PARTIAL") {
    const rawPaid = Math.max(0, Math.round(input.paidAmountIDR ?? 0));
    if (rawPaid >= totalDueIDR) {
      paymentStatus = "PAID";
      paidAmountIDR = totalDueIDR;
    } else if (rawPaid === 0) {
      paymentStatus = "UNPAID";
      paidAmountIDR = 0;
    } else {
      paidAmountIDR = rawPaid;
    }
  } else {
    paidAmountIDR = 0;
  }

  const remainingDueIDR = Math.max(0, totalDueIDR - paidAmountIDR);

  return {
    baseFeeIDR,
    scholarshipPercent,
    scholarshipDiscountIDR,
    totalDueIDR,
    paidAmountIDR,
    remainingDueIDR,
    paymentStatus
  };
}

export function summarizeStudents(students: readonly StudentRecord[]): StudentSummaryMetrics {
  let paidCount = 0;
  let partialCount = 0;
  let unpaidCount = 0;
  let scholarshipCount = 0;
  let totalBilledIDR = 0;
  let totalCollectedIDR = 0;
  let totalScholarshipDiscountIDR = 0;

  for (const s of students) {
    if (s.paymentStatus === "PAID") paidCount++;
    else if (s.paymentStatus === "PARTIAL") partialCount++;
    else unpaidCount++;

    if (s.hasScholarship) scholarshipCount++;
    totalBilledIDR += s.totalDueIDR;
    totalCollectedIDR += Math.min(s.totalDueIDR, s.paidAmountIDR);
    totalScholarshipDiscountIDR += s.scholarshipDiscountIDR;
  }

  return {
    totalStudents: students.length,
    paidCount,
    partialCount,
    unpaidCount,
    scholarshipCount,
    totalBilledIDR,
    totalCollectedIDR,
    totalOutstandingIDR: Math.max(0, totalBilledIDR - totalCollectedIDR),
    totalScholarshipDiscountIDR
  };
}

export function formatIDR(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(amount)))}`;
}

export function getStudentMembershipStatus(student: Pick<StudentRecord, "membershipStatus">): MembershipStatus {
  if (student.membershipStatus === "ON_LEAVE" || student.membershipStatus === "INACTIVE") {
    return student.membershipStatus;
  }
  return "ACTIVE";
}

export function getStudentSppStartPeriod(
  student: Pick<StudentRecord, "sppStartPeriod" | "enrollmentDate">
): string {
  if (student.sppStartPeriod && /^\d{4}-(0[1-9]|1[0-2])$/.test(student.sppStartPeriod)) {
    return student.sppStartPeriod;
  }
  return student.enrollmentDate.slice(0, 7);
}

export function getStudentUniformStatus(
  student: Pick<StudentRecord, "uniformType" | "uniformStatus">
): UniformFulfillmentStatus {
  if (
    student.uniformStatus === "NOT_ORDERED" ||
    student.uniformStatus === "ORDERED" ||
    student.uniformStatus === "DELIVERED"
  ) {
    return student.uniformStatus;
  }
  return student.uniformType === "none" ? "NOT_ORDERED" : "ORDERED";
}

export function generateReceiptNumber(prefix: "REG" | "SPP", periodOrDate: string, seed: string): string {
  const compact = periodOrDate.replace(/[^0-9]/g, "").slice(0, 6) || "202600";
  const tail = seed.replace(/[^A-Za-z0-9]/g, "").slice(-4).toUpperCase().padStart(4, "0");
  return `KWT-${prefix}-${compact}-${tail}`;
}
