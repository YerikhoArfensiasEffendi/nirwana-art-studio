export type PaymentStatus = "UNPAID" | "PARTIAL" | "PAID";
export type UniformType = "none" | "child" | "adult";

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
  readonly age: number | null;
  readonly schoolName: string | null;
  readonly guardianName: string | null;
  readonly phone: string;
  readonly address: string | null;
  readonly includeRegistrationFee: boolean;
  readonly includeMonthlySpp: boolean;
  readonly uniformType: UniformType;
  readonly extraFeeIDR: number;
  readonly baseFeeIDR: number;
  readonly hasScholarship: boolean;
  readonly scholarshipType: string | null;
  readonly scholarshipPercent: number;
  readonly scholarshipDiscountIDR: number;
  readonly totalDueIDR: number;
  readonly paymentStatus: PaymentStatus;
  readonly paidAmountIDR: number;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateStudentData {
  readonly studentCode: string;
  readonly fullName: string;
  readonly classSlug: string;
  readonly enrollmentDate: string;
  readonly age: number | null;
  readonly schoolName: string | null;
  readonly guardianName: string | null;
  readonly phone: string;
  readonly address: string | null;
  readonly includeRegistrationFee: boolean;
  readonly includeMonthlySpp: boolean;
  readonly uniformType: UniformType;
  readonly extraFeeIDR: number;
  readonly baseFeeIDR: number;
  readonly hasScholarship: boolean;
  readonly scholarshipType: string | null;
  readonly scholarshipPercent: number;
  readonly scholarshipDiscountIDR: number;
  readonly totalDueIDR: number;
  readonly paymentStatus: PaymentStatus;
  readonly paidAmountIDR: number;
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
    if (
      typeof input.customDiscountIDR === "number" &&
      input.customDiscountIDR > 0 &&
      input.scholarshipPercent === 0
    ) {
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

  if (totalDueIDR === 0 && input.hasScholarship) {
    // Full 100% scholarship covers the entire due amount
    paymentStatus = "PAID";
    paidAmountIDR = 0;
  } else if (paymentStatus === "PAID") {
    paidAmountIDR = totalDueIDR;
  } else if (paymentStatus === "PARTIAL") {
    const rawPaid = Math.max(0, Math.round(input.paidAmountIDR ?? 0));
    if (rawPaid >= totalDueIDR && totalDueIDR > 0) {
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
