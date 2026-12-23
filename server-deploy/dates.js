// Calendar dates belong to a day, while timestamps represent an instant.
// Keep YYYY-MM-DD for storage and comparisons, regardless of regional format.
function localYmd(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
}

function localDate(value) {
  return new Date(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value + 'T00:00:00' : value);
}

function displayDate(value) {
  if (!value) return '';
  const date = localDate(value);
  if (isNaN(date)) return String(value);
  return date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function addCalendarMonths(value, months) {
  if (!value) return '';
  const date = localDate(value);
  if (isNaN(date)) return '';
  const day = date.getDate();
  date.setMonth(date.getMonth() + months, 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, last));
  return localYmd(date);
}

module.exports = { localYmd, localDate, displayDate, addCalendarMonths };
