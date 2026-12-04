const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const local = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function money(value) {
  if (value == null || !Number.isFinite(value)) return '—';
  const absolute = BigInt(Math.abs(value));
  const decimal =
    (value < 0 ? '-' : '') + absolute / 100n + '.' + String(absolute % 100n).padStart(2, '0');
  return inr.format(decimal);
}
export function dateInput(value = new Date()) {
  const parts = Object.fromEntries(
    local.formatToParts(new Date(value)).map(({ type, value }) => [type, value]),
  );
  return parts.year.padStart(4, '0') + '-' + parts.month + '-' + parts.day;
}
export const currentMonth = () => dateInput().slice(0, 7);
export const displayDate = (value) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
export const labelMonth = (value) =>
  new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(value + '-01T00:00:00Z'),
  );
export function toPaise(value) {
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}
export const rupeeInput = (paise) => String(paise / 100);
export const paymentMethods = [
  'Cash',
  'UPI',
  'Debit card',
  'Credit card',
  'Bank transfer',
  'Other',
];
export function downloadCsv(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
