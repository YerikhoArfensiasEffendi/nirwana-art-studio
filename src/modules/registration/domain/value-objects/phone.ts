export function normalizeIndonesianPhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("62")) {
    return `+${digits}`;
  }
  if (digits.startsWith("0")) {
    return `+62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `+62${digits}`;
  }
  return `+${digits}`;
}

export function isValidIndonesianPhone(normalized: string): boolean {
  return /^\+628\d{7,12}$/.test(normalized);
}
