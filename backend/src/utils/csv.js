export function csvCell(value) {
  let text = String(value ?? '');
  // Spreadsheet apps may interpret text starting with these characters as a formula.
  if (
    typeof value === 'string' &&
    !/^-\d+\.\d{2}$/.test(text) &&
    /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(text)
  )
    text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export const csvRow = (values) => values.map(csvCell).join(',') + '\r\n';
export function csvHeaders(res, name) {
  return res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="' + name + '.csv"',
    'Cache-Control': 'no-store',
  });
}
export function rupees(paise) {
  const absolute = BigInt(Math.abs(paise));
  return (paise < 0 ? '-' : '') + absolute / 100n + '.' + String(absolute % 100n).padStart(2, '0');
}
