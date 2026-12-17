import { z } from "zod";
import {
  isValidIndonesianPhone,
  normalizeIndonesianPhone
} from "@/modules/registration/domain/value-objects/phone";

export const registrationFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Nama lengkap minimal 3 karakter.")
      .max(120, "Nama lengkap maksimal 120 karakter."),
    email: z
      .string()
      .trim()
      .email("Format alamat email tidak valid.")
      .max(160, "Email maksimal 160 karakter.")
      .transform((val) => val.toLowerCase()),
    phone: z
      .string()
      .trim()
      .min(9, "Nomor WhatsApp / telepon terlalu pendek.")
      .max(24, "Nomor WhatsApp / telepon terlalu panjang.")
      .refine((val) => isValidIndonesianPhone(normalizeIndonesianPhone(val)), {
        message: "Gunakan nomor WhatsApp/telepon Indonesia yang valid (contoh: 0812xxxx)."
      }),
    age: z
      .union([z.number().int().min(3, "Usia minimal 3 tahun.").max(80, "Usia maksimal 80 tahun."), z.null()])
      .optional()
      .default(null),
    guardianName: z
      .string()
      .trim()
      .max(120, "Nama orang tua/wali maksimal 120 karakter.")
      .optional()
      .default(""),
    guardianConsent: z.boolean().optional().default(false),
    programSlug: z
      .string()
      .trim()
      .min(1, "Pilih kelas atau program yang diminati.")
      .max(80, "Slug program tidak valid."),
    message: z
      .string()
      .trim()
      .max(600, "Catatan tambahan maksimal 600 karakter.")
      .optional()
      .default(""),
    consentAccepted: z.literal(true, {
      errorMap: () => ({
        message: "Anda wajib menyetujui pemberitahuan privasi pendaftaran."
      })
    }),
    // Honeypot field: must remain empty for real users
    website: z.string().max(200).optional().default("")
  })
  .superRefine((data, ctx) => {
    if (data.age !== null && data.age < 18) {
      if (!data.guardianName || data.guardianName.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianName"],
          message: "Untuk peserta di bawah 18 tahun, nama orang tua/wali wajib diisi."
        });
      }
      if (!data.guardianConsent) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianConsent"],
          message: "Untuk peserta di bawah 18 tahun, persetujuan orang tua/wali wajib dicentang."
        });
      }
    }
  });

export type RegistrationFormInput = z.input<typeof registrationFormSchema>;
export type RegistrationValidatedInput = z.output<typeof registrationFormSchema>;
