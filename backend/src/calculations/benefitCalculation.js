// BR-10 and BR-11. Owner: Member 2.
import { d, money } from './money.js';
export const yearlyBonus = (sumAssured, ratePer1000) => money(d(sumAssured).div(1000).mul(ratePer1000));
// yearsOnTime = policy years in which every instalment was paid within grace
export function maturityValue({ planType, sumAssured, bonusRatePer1000, yearsOnTime, everLapsed }) {
  if (planType === 'TERM') return { sumAssured: 0, totalBonus: 0, terminalBonus: 0, total: 0 };
  const totalBonus = money(d(yearlyBonus(sumAssured, bonusRatePer1000)).mul(yearsOnTime));
  const terminalBonus = everLapsed ? 0 : money(d(sumAssured).mul(0.05));
  return { sumAssured, totalBonus, terminalBonus, total: money(d(sumAssured).plus(totalBonus).plus(terminalBonus)) };
}
export function paidUpValue({ planType, sumAssured, bonusRatePer1000, termYears, yearsPaid }) {
  const paidUpSumAssured = money(d(sumAssured).mul(yearsPaid).div(termYears));
  const bonus = planType === 'TERM' ? 0 : money(d(yearlyBonus(paidUpSumAssured, bonusRatePer1000)).mul(yearsPaid));
  return { paidUpSumAssured, bonus, total: money(d(paidUpSumAssured).plus(bonus)) };
}
