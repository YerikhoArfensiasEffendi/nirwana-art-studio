export type RegistrationStatus = "PENDING" | "CONTACTED" | "ACCEPTED" | "REJECTED";

export interface RegistrationRecord {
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
  readonly consentAt: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CreateRegistrationData {
  readonly registrationNo: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly age: number | null;
  readonly guardianName: string | null;
  readonly guardianConsent: boolean;
  readonly programSlug: string;
  readonly message: string | null;
  readonly consentVersion: string;
  readonly consentAt: Date;
}

export function generateRegistrationNo(date: Date, randomSuffix: string): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const cleanSuffix = randomSuffix.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 6);
  return `NASW-${yyyy}${mm}${dd}-${cleanSuffix}`;
}
