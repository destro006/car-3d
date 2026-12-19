const DAY_MS = 86400000;
const istanbul = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
const displayDate = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric"
});

// Calendar days are independent of the visitor's time zone and DST transitions.
function dateMs(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== value) {
    return NaN;
  }
  return ms;
}

export function addDays(value, days) {
  const ms = dateMs(value) + days * DAY_MS;
  if (!Number.isFinite(ms)) return "";
  const date = new Date(ms);
  return date.getUTCFullYear() > 9999 ? "" : date.toISOString().slice(0, 10);
}

export function firstPickupDay(now = new Date()) {
  return addDays(istanbul.format(now), 1);
}

export function rentalDays(pickup, dropoff) {
  const days = (dateMs(dropoff) - dateMs(pickup)) / DAY_MS;
  return days > 0 ? days : 0;
}

export function formatDate(value) {
  return displayDate.format(dateMs(value));
}

export function calculateQuote(vehicle, days, extras = []) {
  const base = vehicle.dailyRate * days;
  const items = extras.map((item) => ({ ...item, subtotal: item.rate * days }));
  const total = items.reduce((sum, item) => sum + item.subtotal, base);
  return { base, extras: items, total };
}
