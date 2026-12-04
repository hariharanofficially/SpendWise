export const timezone = 'Asia/Kolkata';
const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function localDay(value = new Date()) {
  const parts = Object.fromEntries(
    calendar.formatToParts(new Date(value)).map(({ type, value }) => [type, value]),
  );
  return parts.year.padStart(4, '0') + '-' + parts.month + '-' + parts.day;
}
const localClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: timezone,
  timeZoneName: 'longOffset',
});
export function ledgerDate(day) {
  // Probe local noon for the UTC offset. The second pass handles a transition near midnight.
  const noon = new Date(day + 'T12:00:00Z');
  const offset = (at) =>
    localClock
      .formatToParts(at)
      .find((part) => part.type === 'timeZoneName')
      .value.replace('GMT', '');
  const midnight = (at) => {
    const [hours, minutes = 0, seconds = 0] = offset(at).slice(1).split(':').map(Number);
    const direction = offset(at).startsWith('-') ? -1 : 1;
    return new Date(
      Date.parse(day + 'T00:00:00Z') - direction * (hours * 3600 + minutes * 60 + seconds) * 1000,
    );
  };
  const candidate = midnight(noon);
  return localDay(candidate) === day ? candidate : midnight(candidate);
}
export function shiftDay(day, count) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
export function shiftMonth(month, count) {
  const date = new Date(month + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}
export const monthRange = (month) => ({
  from: month + '-01',
  to: shiftDay(shiftMonth(month, 1) + '-01', -1),
});
export const dateMatch = ({ from, to }) => ({
  ...(from && { $gte: ledgerDate(from) }),
  ...(to && { $lt: ledgerDate(shiftDay(to, 1)) }),
});
