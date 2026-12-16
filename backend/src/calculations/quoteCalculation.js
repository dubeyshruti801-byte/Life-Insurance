// BR-01 to BR-04. Owner: Member 1.
import { d, money, ageOn, PER_YEAR } from './money.js';
export const DEFAULTS = {
  rebatePer1000: 0.2, rebateFrom: 1000000, tobaccoLoading: 0.25, taxPercent: 0,
  modalLoading: { YEARLY: 0, HALF_YEARLY: 0.02, QUARTERLY: 0.04, MONTHLY: 0.06 },
};
export function checkLimits({ age, termYears, sumAssured }, plan) {
  const errors = [];
  if (age < plan.minEntryAge) errors.push(`Entry age below ${plan.minEntryAge}`);
  if (age > plan.maxEntryAge) errors.push(`Entry age above ${plan.maxEntryAge}`);
  if (termYears < plan.minTerm || termYears > plan.maxTerm) errors.push(`Term must be ${plan.minTerm} to ${plan.maxTerm} years`);
  if (age + termYears > plan.maxMaturityAge) errors.push(`Age plus term must be at most ${plan.maxMaturityAge}`);
  if (sumAssured < plan.minSumAssured || sumAssured > plan.maxSumAssured) errors.push(`Sum assured must be ${plan.minSumAssured} to ${plan.maxSumAssured}`);
  if (sumAssured % plan.sumAssuredStep !== 0) errors.push(`Sum assured must be a multiple of ${plan.sumAssuredStep}`);
  return errors;
}
export const termFactor = (t) => (t <= 10 ? 1.10 : t <= 20 ? 1.00 : 0.95);
// plan.rates = [{ minAge, maxAge, ratePer1000 }]
export function calculateQuote({ dateOfBirth, sumAssured, termYears, paymentMode, tobaccoUse, onDate }, plan, settings = DEFAULTS) {
  const age = ageOn(dateOfBirth, onDate);
  const errors = checkLimits({ age, termYears, sumAssured }, plan);
  const band = plan.rates.find((r) => age >= r.minAge && age <= r.maxAge);
  if (!errors.length && !band) errors.push(`No rate set for age ${age}`);
  if (!PER_YEAR[paymentMode]) errors.push('Unknown payment mode');
  if (errors.length) return { ok: false, age, errors };

  const units = d(sumAssured).div(1000);
  const basePremium = units.mul(band.ratePer1000);
  const factor = termFactor(termYears);
  const afterTerm = basePremium.mul(factor);
  const rebate = sumAssured >= settings.rebateFrom ? units.mul(settings.rebatePer1000) : d(0);
  const afterRebate = afterTerm.minus(rebate);
  const tobaccoExtra = tobaccoUse ? afterRebate.mul(settings.tobaccoLoading) : d(0);
  const annual = afterRebate.plus(tobaccoExtra).toDecimalPlaces(2);
  const loading = settings.modalLoading[paymentMode];
  const installment = annual.mul(d(1).plus(loading)).div(PER_YEAR[paymentMode])
    .mul(d(1).plus(d(settings.taxPercent).div(100)));
  return {
    ok: true, age, ratePer1000: band.ratePer1000,
    basePremium: money(basePremium), termFactor: factor,
    termAdjustment: money(afterTerm.minus(basePremium)),
    rebate: money(rebate), tobaccoExtra: money(tobaccoExtra),
    annualPremium: money(annual), modalLoading: loading,
    installmentPremium: money(installment), installmentsPerYear: PER_YEAR[paymentMode],
  };
}
