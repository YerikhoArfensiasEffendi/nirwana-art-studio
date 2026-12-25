export type NotificationCategory =
  | "NEW_REGISTRATION"
  | "ENROLLMENT_ACCEPTED"
  | "BILLING_FINANCE";

export const VALID_NOTIFICATION_CATEGORIES: readonly NotificationCategory[] = [
  "NEW_REGISTRATION",
  "ENROLLMENT_ACCEPTED",
  "BILLING_FINANCE"
] as const;

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  NEW_REGISTRATION: "Pendaftar Siswa Baru",
  ENROLLMENT_ACCEPTED: "Siswa Resmi Diterima",
  BILLING_FINANCE: "Administrasi Keuangan & SPP"
};

export const NOTIFICATION_CATEGORY_DESCRIPTIONS: Record<NotificationCategory, string> = {
  NEW_REGISTRATION: "Menerima notifikasi langsung saat ada calon siswa mendaftar lewat web publik.",
  ENROLLMENT_ACCEPTED: "Menerima salinan data saat pendaftar dikonversi menjadi siswa aktif.",
  BILLING_FINANCE: "Tugas bendahara / administrasi tagihan registrasi, seragam, dan SPP bulanan."
};

export interface EmailRecipientRecord {
  readonly id: string;
  readonly name: string;
  readonly roleLabel: string;
  readonly email: string;
  readonly categories: readonly NotificationCategory[];
  readonly active: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateEmailRecipientData {
  readonly name: string;
  readonly roleLabel: string;
  readonly email: string;
  readonly categories: readonly NotificationCategory[];
  readonly active?: boolean;
}

export interface UpdateEmailRecipientData {
  readonly name?: string;
  readonly roleLabel?: string;
  readonly email?: string;
  readonly categories?: readonly NotificationCategory[];
  readonly active?: boolean;
}

export interface EmailRecipientRepository {
  listAll(): Promise<EmailRecipientRecord[]>;
  findById(id: string): Promise<EmailRecipientRecord | null>;
  findByEmail(email: string): Promise<EmailRecipientRecord | null>;
  create(data: CreateEmailRecipientData): Promise<EmailRecipientRecord>;
  update(
    id: string,
    data: UpdateEmailRecipientData
  ): Promise<EmailRecipientRecord | null>;
  remove(id: string): Promise<boolean>;
}

export function normalizeCategories(
  raw: readonly string[]
): NotificationCategory[] {
  const valid = new Set<NotificationCategory>();
  for (const item of raw) {
    if (
      item === "NEW_REGISTRATION" ||
      item === "ENROLLMENT_ACCEPTED" ||
      item === "BILLING_FINANCE"
    ) {
      valid.add(item);
    }
  }
  return Array.from(valid);
}
