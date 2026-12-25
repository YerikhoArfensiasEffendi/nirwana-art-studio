import type { RegistrationRepository } from "@/modules/registration/domain/contracts/registration-repository";
import type {
  RegistrationRecord,
  RegistrationStatus
} from "@/modules/registration/domain/entities/registration";
import { createStudentUseCase } from "@/modules/students/application/use-cases/manage-students";
import type { StudentRepository } from "@/modules/students/domain/contracts/student-repository";
import type { StudentRecord } from "@/modules/students/domain/entities/student";
import {
  VALID_CLASS_SLUGS,
  type StudentInputPayload
} from "@/modules/students/presentation/schemas/student-schema";

export interface SerializedRegistration {
  readonly id: string;
  readonly registrationNo: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly age: number | null;
  readonly guardianName: string | null;
  readonly guardianConsent: boolean;
  readonly programSlug: string;
  readonly message: string | null;
  readonly status: RegistrationStatus;
  readonly consentVersion: string;
  readonly consentAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RegistrationSummaryMetrics {
  readonly total: number;
  readonly pendingCount: number;
  readonly contactedCount: number;
  readonly acceptedCount: number;
  readonly rejectedCount: number;
}

export function serializeRegistration(record: RegistrationRecord): SerializedRegistration {
  return {
    id: record.id,
    registrationNo: record.registrationNo,
    fullName: record.fullName,
    email: record.email,
    phone: record.phone,
    age: record.age,
    guardianName: record.guardianName,
    guardianConsent: record.guardianConsent,
    programSlug: record.programSlug,
    message: record.message,
    status: record.status,
    consentVersion: record.consentVersion,
    consentAt: record.consentAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString()
  };
}

export function summarizeRegistrations(
  rows: readonly { readonly status: RegistrationStatus }[]
): RegistrationSummaryMetrics {
  let pendingCount = 0;
  let contactedCount = 0;
  let acceptedCount = 0;
  let rejectedCount = 0;

  for (const r of rows) {
    if (r.status === "PENDING") pendingCount++;
    else if (r.status === "CONTACTED") contactedCount++;
    else if (r.status === "ACCEPTED") acceptedCount++;
    else if (r.status === "REJECTED") rejectedCount++;
  }

  return {
    total: rows.length,
    pendingCount,
    contactedCount,
    acceptedCount,
    rejectedCount
  };
}

export async function listRegistrationsUseCase(
  repository: RegistrationRepository
): Promise<{
  registrations: SerializedRegistration[];
  summary: RegistrationSummaryMetrics;
}> {
  const rows = await repository.listAll();
  const registrations = rows.map(serializeRegistration);
  return {
    registrations,
    summary: summarizeRegistrations(registrations)
  };
}

export async function updateRegistrationStatusUseCase(
  repository: RegistrationRepository,
  id: string,
  status: RegistrationStatus
): Promise<SerializedRegistration | null> {
  const updated = await repository.updateStatus(id, status);
  return updated ? serializeRegistration(updated) : null;
}

export async function deleteRegistrationUseCase(
  repository: RegistrationRepository,
  id: string
): Promise<boolean> {
  return repository.remove(id);
}

export type EnrollRegistrationResult =
  | {
      readonly ok: true;
      readonly student: StudentRecord;
      readonly registration: SerializedRegistration;
    }
  | {
      readonly ok: false;
      readonly code: "NOT_FOUND" | "ALREADY_ACCEPTED" | "INVALID_CLASS";
      readonly message: string;
    };

function resolveValidClassSlug(
  slug: string
): StudentInputPayload["classSlug"] | null {
  return (VALID_CLASS_SLUGS as readonly string[]).includes(slug)
    ? (slug as StudentInputPayload["classSlug"])
    : null;
}

function toIsoDate(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function findLinkedStudentByRegistrationNo(
  students: readonly StudentRecord[],
  registrationNo: string
): StudentRecord | null {
  const token = registrationNo.trim();
  if (!token) return null;
  return students.find((s) => (s.notes ?? "").includes(token)) ?? null;
}

export async function enrollRegistrationAsStudentUseCase(
  registrationRepo: RegistrationRepository,
  studentRepo: StudentRepository,
  registrationId: string,
  now: Date = new Date()
): Promise<EnrollRegistrationResult> {
  const reg = await registrationRepo.findById(registrationId);
  if (!reg) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Data pendaftaran tidak ditemukan."
    };
  }

  const existingStudents = await studentRepo.listAll();
  const linkedStudent = findLinkedStudentByRegistrationNo(
    existingStudents,
    reg.registrationNo
  );

  if (linkedStudent) {
    if (reg.status !== "ACCEPTED") {
      await registrationRepo.updateStatus(reg.id, "ACCEPTED");
    }
    return {
      ok: false,
      code: "ALREADY_ACCEPTED",
      message: `Pendaftar ${reg.registrationNo} sudah terdaftar di Semua Siswa (${linkedStudent.studentCode}).`
    };
  }

  const validClassSlug = resolveValidClassSlug(reg.programSlug);
  if (!validClassSlug) {
    return {
      ok: false,
      code: "INVALID_CLASS",
      message: `Program "${reg.programSlug}" tidak cocok dengan kelas aktif.`
    };
  }

  const uniformType =
    validClassSlug === "kelas-nikelwarti" || validClassSlug === "kelas-privat-tari"
      ? "adult"
      : "child";

  const noteParts = [`Dari Pendaftaran Online ${reg.registrationNo}`];
  if (reg.message && reg.message.trim().length > 0) {
    noteParts.push(reg.message.trim());
  }

  const enrollDate = toIsoDate(now);
  const student = await createStudentUseCase(studentRepo, {
    fullName: reg.fullName,
    classSlug: validClassSlug,
    enrollmentDate: enrollDate,
    membershipStatus: "ACTIVE",
    sppStartPeriod: enrollDate.slice(0, 7),
    age: reg.age,
    schoolName: "",
    guardianName: reg.guardianName ?? "",
    phone: reg.phone,
    address: "",
    includeRegistrationFee: true,
    includeMonthlySpp: false,
    uniformType,
    uniformSize: "",
    uniformStatus: "ORDERED",
    extraFeeIDR: 0,
    hasScholarship: false,
    scholarshipType: "",
    scholarshipPercent: 0,
    customDiscountIDR: 0,
    paymentStatus: "UNPAID",
    paidAmountIDR: 0,
    notes: noteParts.join(" — ").slice(0, 300)
  });

  const updatedReg = await registrationRepo.updateStatus(reg.id, "ACCEPTED");

  return {
    ok: true,
    student,
    registration: serializeRegistration(updatedReg ?? { ...reg, status: "ACCEPTED" })
  };
}
