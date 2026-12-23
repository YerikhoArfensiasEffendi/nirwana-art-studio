/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR)
 * and escapes RFC 4180 CSV cells.
 */
export function escapeCsvCell(
  value: string | number | boolean | null | undefined
): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  headers: readonly string[],
  rows: readonly (readonly (string | number | boolean | null | undefined)[])[]
): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  // UTF-8 BOM for clean Indonesian character rendering in Excel
  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
}
