import { normalizeIndonesianPhone } from "@/modules/registration/domain/value-objects/phone";
import type { StudentRepository } from "@/modules/students/domain/contracts/student-repository";
import {
  calculateStudentBilling,
  generateReceiptNumber,
  summarizeStudents,
  type StudentRecord,
  type StudentSummaryMetrics
} from "@/modules/students/domain/entities/student";
import type { StudentInputPayload } from "@/modules/students/presentation/schemas/student-schema";

function generateStudentCode(
  existing: readonly StudentRecord[],
  offset: number = 0
): string {
  const year = new Date().getFullYear();
  let maxNum = 0;
  for (const s of existing) {
    const match = /(\d+)$/.exec(s.studentCode);
    if (match) {
      const parsed = parseInt(match[1] ?? "0", 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `NASW-${year}-${String(maxNum + 1 + offset).padStart(3, "0")}`;
}

function isUniqueStudentCodeError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code?: unknown }).code) : "";
  const msg = "message" in error ? String((error as { message?: unknown }).message) : "";
  return code === "P2002" || /unique constraint/i.test(msg);
}

export async function listStudentsUseCase(
  repository: StudentRepository
): Promise<{ students: StudentRecord[]; summary: StudentSummaryMetrics }> {
  const students = await repository.listAll();
  return {
    students,
    summary: summarizeStudents(students)
  };
}

export async function createStudentUseCase(
  repository: StudentRepository,
  payload: StudentInputPayload
): Promise<StudentRecord> {
  const normalizedPhone = normalizeIndonesianPhone(payload.phone);

  const billing = calculateStudentBilling({
    includeRegistrationFee: payload.includeRegistrationFee,
    includeMonthlySpp: payload.includeMonthlySpp,
    uniformType: payload.uniformType,
    extraFeeIDR: payload.extraFeeIDR,
    hasScholarship: payload.hasScholarship,
    scholarshipPercent: payload.scholarshipPercent,
    customDiscountIDR: payload.customDiscountIDR,
    paymentStatus: payload.paymentStatus,
    paidAmountIDR: payload.paidAmountIDR
  });

  const resolvedUniformStatus =
    payload.uniformStatus ??
    (payload.uniformType === "none" ? "NOT_ORDERED" : "ORDERED");
  const resolvedSppStartPeriod =
    payload.sppStartPeriod?.trim() || payload.enrollmentDate.slice(0, 7);

  const baseData = {
    fullName: payload.fullName.trim(),
    classSlug: payload.classSlug,
    enrollmentDate: payload.enrollmentDate,
    membershipStatus: payload.membershipStatus ?? "ACTIVE",
    sppStartPeriod: resolvedSppStartPeriod,
    age: payload.age,
    schoolName: payload.schoolName.trim() || null,
    guardianName: payload.guardianName.trim() || null,
    phone: normalizedPhone,
    address: payload.address.trim() || null,
    includeRegistrationFee: payload.includeRegistrationFee,
    includeMonthlySpp: payload.includeMonthlySpp,
    uniformType: payload.uniformType,
    uniformSize: payload.uniformSize?.trim() || null,
    uniformStatus: resolvedUniformStatus,
    extraFeeIDR: payload.extraFeeIDR,
    baseFeeIDR: billing.baseFeeIDR,
    hasScholarship: payload.hasScholarship,
    scholarshipType: payload.hasScholarship ? payload.scholarshipType.trim() || "Beasiswa" : null,
    scholarshipPercent: billing.scholarshipPercent,
    scholarshipDiscountIDR: billing.scholarshipDiscountIDR,
    totalDueIDR: billing.totalDueIDR,
    paymentStatus: billing.paymentStatus,
    paidAmountIDR: billing.paidAmountIDR,
    receiptNo:
      billing.paymentStatus === "PAID" || billing.paymentStatus === "PARTIAL"
        ? generateReceiptNumber("REG", payload.enrollmentDate, String(Date.now()))
        : null,
    notes: payload.notes.trim() || null
  };

  // Retry up to 5 times if concurrent writes collide on @unique studentCode
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const existing = await repository.listAll();
    const studentCode = generateStudentCode(existing, attempt);
    try {
      return await repository.create({
        studentCode,
        ...baseData
      });
    } catch (error) {
      if (!isUniqueStudentCodeError(error) || attempt === 4) {
        throw error;
      }
    }
  }

  throw new Error("Gagal menghasilkan kode siswa unik setelah beberapa percobaan.");
}

export async function updateStudentUseCase(
  repository: StudentRepository,
  id: string,
  payload: StudentInputPayload
): Promise<StudentRecord | null> {
  const normalizedPhone = normalizeIndonesianPhone(payload.phone);
  const billing = calculateStudentBilling({
    includeRegistrationFee: payload.includeRegistrationFee,
    includeMonthlySpp: payload.includeMonthlySpp,
    uniformType: payload.uniformType,
    extraFeeIDR: payload.extraFeeIDR,
    hasScholarship: payload.hasScholarship,
    scholarshipPercent: payload.scholarshipPercent,
    customDiscountIDR: payload.customDiscountIDR,
    paymentStatus: payload.paymentStatus,
    paidAmountIDR: payload.paidAmountIDR
  });

  const existing = await repository.findById(id);
  const resolvedUniformStatus =
    payload.uniformStatus ??
    existing?.uniformStatus ??
    (payload.uniformType === "none" ? "NOT_ORDERED" : "ORDERED");
  const resolvedSppStartPeriod =
    payload.sppStartPeriod?.trim() ||
    existing?.sppStartPeriod ||
    payload.enrollmentDate.slice(0, 7);
  const resolvedReceiptNo =
    billing.paymentStatus === "PAID" || billing.paymentStatus === "PARTIAL"
      ? existing?.receiptNo ??
        generateReceiptNumber("REG", payload.enrollmentDate, existing?.studentCode ?? id)
      : null;

  return repository.update(id, {
    fullName: payload.fullName.trim(),
    classSlug: payload.classSlug,
    enrollmentDate: payload.enrollmentDate,
    membershipStatus: payload.membershipStatus ?? existing?.membershipStatus ?? "ACTIVE",
    sppStartPeriod: resolvedSppStartPeriod,
    age: payload.age,
    schoolName: payload.schoolName.trim() || null,
    guardianName: payload.guardianName.trim() || null,
    phone: normalizedPhone,
    address: payload.address.trim() || null,
    includeRegistrationFee: payload.includeRegistrationFee,
    includeMonthlySpp: payload.includeMonthlySpp,
    uniformType: payload.uniformType,
    uniformSize: payload.uniformSize?.trim() || null,
    uniformStatus: resolvedUniformStatus,
    extraFeeIDR: payload.extraFeeIDR,
    baseFeeIDR: billing.baseFeeIDR,
    hasScholarship: payload.hasScholarship,
    scholarshipType: payload.hasScholarship ? payload.scholarshipType.trim() || "Beasiswa" : null,
    scholarshipPercent: billing.scholarshipPercent,
    scholarshipDiscountIDR: billing.scholarshipDiscountIDR,
    totalDueIDR: billing.totalDueIDR,
    paymentStatus: billing.paymentStatus,
    paidAmountIDR: billing.paidAmountIDR,
    receiptNo: resolvedReceiptNo,
    notes: payload.notes.trim() || null
  });
}

export async function deleteStudentUseCase(
  repository: StudentRepository,
  id: string
): Promise<boolean> {
  return repository.remove(id);
}
