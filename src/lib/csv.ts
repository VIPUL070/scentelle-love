/**
 * CSV for spreadsheet export. Cells starting with = + - @ (or a tab / CR) are prefixed with an
 * apostrophe so Excel and Sheets can't run them as formulas: subscriber emails are user input.
 */
export function csvCell(value: string | number | Date | null | undefined): string {
  let text = value instanceof Date ? value.toISOString() : value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: readonly string[], rows: readonly (readonly (string | number | Date | null | undefined)[])[]): string {
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
