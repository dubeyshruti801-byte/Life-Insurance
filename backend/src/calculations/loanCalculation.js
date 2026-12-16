// BR-13. Owner: Member 3.
import { d, money, daysBetween } from './money.js';
export const maxLoan = (surrenderValue) => money(d(surrenderValue).mul(0.8));
export function accrue({ principalOutstanding, interestOutstanding, interestAccruedUpto }, onDate) {
  const days = Math.max(0, daysBetween(interestAccruedUpto, onDate));
  const interest = money(d(interestOutstanding).plus(d(principalOutstanding).mul(0.10).mul(days).div(365)));
  return { principalOutstanding, interestOutstanding: interest, interestAccruedUpto: days ? onDate : interestAccruedUpto,
    totalOutstanding: money(d(principalOutstanding).plus(interest)) };
}
export function repay(loan, amount, onDate) {
  const now = accrue(loan, onDate);
  if (!(amount > 0) || amount > now.totalOutstanding) return { ok: false, error: 'Amount must be above 0 and at most the outstanding total' };
  const interestPart = Math.min(amount, now.interestOutstanding);
  const principalPart = money(d(amount).minus(interestPart));
  return { ok: true, interestPart, principalPart,
    principalOutstanding: money(d(now.principalOutstanding).minus(principalPart)),
    interestOutstanding: money(d(now.interestOutstanding).minus(interestPart)), interestAccruedUpto: now.interestAccruedUpto };
}
export const shouldForeclose = (totalOutstanding, surrenderValue) => totalOutstanding >= surrenderValue;
