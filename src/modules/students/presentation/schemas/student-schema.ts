import { z } from "zod";

export const VALID_CLASS_SLUGS = [
  "kelas-ngrayung",
  "kelas-tawing",
  "kelas-sindhet",
  "kelas-lumaksono",
  "kelas-nikelwarti",
  "kelas-privat-tari"
] as const;

export const studentInputSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Nama lengkap siswa minimal 2 karakter.")
      .max(120, "Nama lengkap maksimal 120 karakter."),
    classSlug: z.enum(VALID_CLASS_SLUGS, {
      errorMap: () => ({ message: "Pilih jenjang kelas resmi Nirwana Art Studio." })
    }),
    enrollmentDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal masuk harus YYYY-MM-DD."),
    age: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
      z
        .number()
        .int()
        .min(3, "Usia minimal 3 tahun.")
        .max(80, "Usia maksimal 80 tahun.")
        .nullable()
    ),
    schoolName: z
      .string()
      .trim()
      .max(120, "Asal sekolah maksimal 120 karakter.")
      .optional()
      .default(""),
    guardianName: z
      .string()
      .trim()
      .max(120, "Nama orang tua/wali maksimal 120 karakter.")
      .optional()
      .default(""),
    phone: z
      .string()
      .trim()
      .min(9, "Nomor WhatsApp minimal 9 digit.")
      .max(25, "Nomor WhatsApp terlalu panjang."),
    address: z
      .string()
      .trim()
      .max(200, "Alamat maksimal 200 karakter.")
      .optional()
      .default(""),
    includeRegistrationFee: z.boolean().default(true),
    includeMonthlySpp: z.boolean().default(true),
    uniformType: z.enum(["none", "child", "adult"]).default("none"),
    extraFeeIDR: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? 0 : Number(val)),
      z.number().int().min(0, "Biaya tambahan tidak boleh negatif.").max(10000000)
    ),
    hasScholarship: z.boolean().default(false),
    scholarshipType: z
      .string()
      .trim()
      .max(100, "Nama jenis beasiswa maksimal 100 karakter.")
      .optional()
      .default(""),
    scholarshipPercent: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? 0 : Number(val)),
      z.number().int().min(0).max(100)
    ),
    customDiscountIDR: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? 0 : Number(val)),
      z.number().int().min(0).max(10000000)
    ),
    paymentStatus: z.enum(["UNPAID", "PARTIAL", "PAID"]).default("UNPAID"),
    paidAmountIDR: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? 0 : Number(val)),
      z.number().int().min(0).max(20000000)
    ),
    notes: z
      .string()
      .trim()
      .max(300, "Catatan maksimal 300 karakter.")
      .optional()
      .default("")
  })
  .superRefine((data, ctx) => {
    if (data.hasScholarship && !data.scholarshipType.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scholarshipType"],
        message: "Isi jenis atau keterangan beasiswa (mis. Beasiswa Prestasi / Keringanan 50%)."
      });
    }
    if (data.hasScholarship && data.scholarshipPercent <= 0 && data.customDiscountIDR <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scholarshipPercent"],
        message: "Tentukan persentase atau nominal potongan beasiswa."
      });
    }
  });

export type StudentInputPayload = z.infer<typeof studentInputSchema>;
