import crypto from "node:crypto";
import type {
  RegistrationNotifier,
  RegistrationRepository
} from "@/modules/registration/domain/contracts/registration-repository";
import {
  generateRegistrationNo,
  type RegistrationRecord
} from "@/modules/registration/domain/entities/registration";
import { normalizeIndonesianPhone } from "@/modules/registration/domain/value-objects/phone";
import {
  registrationFormSchema,
  type RegistrationFormInput
} from "@/modules/registration/presentation/schemas/registration-schema";

export type SubmitRegistrationErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_PROGRAM"
  | "DUPLICATE_SUBMISSION"
  | "SPAM_DETECTED"
  | "STORAGE_ERROR";

export type SubmitRegistrationResult =
  | {
      readonly ok: true;
      readonly registration: RegistrationRecord;
      readonly notificationQueued: boolean;
    }
  | {
      readonly ok: false;
      readonly code: SubmitRegistrationErrorCode;
      readonly message: string;
      readonly fieldErrors?: Record<string, string[]>;
    };

export interface SubmitRegistrationDeps {
  readonly repository: RegistrationRepository;
  readonly notifier: RegistrationNotifier;
  readonly isActiveProgramSlug: (slug: string) => boolean;
  readonly consentVersion: string;
  readonly deduplicationWindowMs: number;
  readonly now?: () => Date;
}

export async function submitRegistrationUseCase(
  rawInput: RegistrationFormInput | unknown,
  deps: SubmitRegistrationDeps
): Promise<SubmitRegistrationResult> {
  const parsed = registrationFormSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Data pendaftaran belum valid. Periksa kembali isian formulir.",
      fieldErrors: parsed.error.flatten().fieldErrors
    };
  }

  const input = parsed.data;

  // Silent honeypot protection
  if (input.website.trim().length > 0) {
    return {
      ok: false,
      code: "SPAM_DETECTED",
      message: "Permintaan tidak dapat diproses."
    };
  }

  if (!deps.isActiveProgramSlug(input.programSlug)) {
    return {
      ok: false,
      code: "INVALID_PROGRAM",
      message: "Program atau kelas yang dipilih tidak aktif atau tidak tersedia.",
      fieldErrors: {
        programSlug: ["Pilih kelas resmi Nirwana Art Studio yang sedang aktif."]
      }
    };
  }

  const now = deps.now ? deps.now() : new Date();
  const normalizedPhone = normalizeIndonesianPhone(input.phone);

  try {
    const duplicate = await deps.repository.findRecentDuplicate({
      email: input.email,
      phone: normalizedPhone,
      programSlug: input.programSlug,
      since: new Date(now.getTime() - deps.deduplicationWindowMs)
    });

    if (duplicate) {
      return {
        ok: false,
        code: "DUPLICATE_SUBMISSION",
        message: `Pendaftaran untuk kelas ini baru saja diterima dengan nomor ${duplicate.registrationNo}. Silakan konfirmasi via WhatsApp Admin jika perlu perubahan.`
      };
    }

    const randomSuffix = crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
    const registrationNo = generateRegistrationNo(now, randomSuffix);

    const record = await deps.repository.create({
      registrationNo,
      fullName: input.fullName,
      email: input.email,
      phone: normalizedPhone,
      age: input.age,
      guardianName: input.guardianName.trim() ? input.guardianName.trim() : null,
      guardianConsent: Boolean(input.guardianConsent),
      programSlug: input.programSlug,
      message: input.message.trim() ? input.message.trim() : null,
      consentVersion: deps.consentVersion,
      consentAt: now
    });

    // Section 7.8: Email notification failure must NEVER roll back a saved registration
    let notificationQueued = false;
    try {
      await deps.notifier.notifyNewRegistration({
        registrationNo: record.registrationNo,
        programSlug: record.programSlug,
        createdAt: record.createdAt,
        fullName: record.fullName,
        email: record.email,
        phone: record.phone,
        age: record.age,
        guardianName: record.guardianName,
        message: record.message
      });
      notificationQueued = true;
    } catch {
      notificationQueued = false;
    }

    return {
      ok: true,
      registration: record,
      notificationQueued
    };
  } catch {
    return {
      ok: false,
      code: "STORAGE_ERROR",
      message:
        "Sistem pendaftaran sedang mengalami kendala penyimpanan. Silakan coba lagi beberapa saat atau daftar lewat WhatsApp Admin."
    };
  }
}
