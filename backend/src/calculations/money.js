// Shared helpers. Owner: Phase 0 (do not edit on feature branches).
import Decimal from 'decimal.js';
Decimal.set({ rounding: Decimal.ROUND_HALF_UP });
export const d = (v) => new Decimal(v);
export const money = (v) => new Decimal(v).toDecimalPlaces(2).toNumber();

// All dates are 'YYYY-MM-DD' strings, handled in UTC.
const parse = (s) => new Date(`${s}T00:00:00Z`);
const fmt = (x) => x.toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((parse(to) - parse(from)) / 86400000);
export const addDays = (s, n) => fmt(new Date(parse(s).getTime() + n * 86400000));
export const addMonths = (s, n) => {
  const a = parse(s);
  const first = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(a.getUTCDate(), last));
  return fmt(first);
};
export const ageOn = (dob, on) => {
  const b = parse(dob), o = parse(on);
  let age = o.getUTCFullYear() - b.getUTCFullYear();
  if (o.getUTCMonth() < b.getUTCMonth() || (o.getUTCMonth() === b.getUTCMonth() && o.getUTCDate() < b.getUTCDate())) age--;
  return age;
};
export const PER_YEAR = { YEARLY: 1, HALF_YEARLY: 2, QUARTERLY: 4, MONTHLY: 12 };
