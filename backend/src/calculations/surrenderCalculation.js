// BR-12. Owner: Member 3.
import { d, money } from './money.js';
import { paidUpValue } from './benefitCalculation.js';
export const ssvFactor = (years) => (years > 10 ? 0.75 : years >= 6 ? 0.60 : years >= 4 ? 0.45 : 0.35);
// premiumsPaidExcludingFirstYear = sum of paid instalments numbered above installmentsPerYear
export function surrenderValue({ yearsPaid, premiumsPaidExcludingFirstYear, ...policy }) {
  if (policy.planType === 'TERM') return { ok: false, error: 'Term plans have no surrender value' };
  if (yearsPaid < 3) return { ok: false, error: 'Surrender is allowed after 3 full years paid' };
  const gsv = money(d(premiumsPaidExcludingFirstYear).mul(0.3));
  const factor = ssvFactor(yearsPaid);
  const ssv = money(d(paidUpValue({ ...policy, yearsPaid }).total).mul(factor));
  return { ok: true, yearsPaid, gsv, ssv, factor, surrenderValue: Math.max(gsv, ssv) };
}
