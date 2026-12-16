// Every expected number below comes from the BRD (BR examples and AC-1 to AC-9).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuote } from '../src/calculations/quoteCalculation.js';
import { checkNominees } from '../src/calculations/nomineeRules.js';
import { allocatePayment } from '../src/calculations/paymentRules.js';
import { calculateRevival } from '../src/calculations/revivalCalculation.js';
import { maturityValue, paidUpValue } from '../src/calculations/benefitCalculation.js';
import { surrenderValue } from '../src/calculations/surrenderCalculation.js';
import { maxLoan } from '../src/calculations/loanCalculation.js';
import { claimAmount, splitPayout } from '../src/calculations/claimCalculation.js';

const plan = { minEntryAge: 18, maxEntryAge: 55, minTerm: 10, maxTerm: 30, maxMaturityAge: 65, minSumAssured: 100000,
  maxSumAssured: 10000000, sumAssuredStep: 10000, rates: [{ minAge: 26, maxAge: 35, ratePer1000: 4.5 }] };
const input = { dateOfBirth: '1996-01-01', sumAssured: 1000000, termYears: 20, paymentMode: 'MONTHLY', tobaccoUse: false, onDate: '2026-12-16' };
const policy = { planType: 'ENDOWMENT', sumAssured: 1000000, bonusRatePer1000: 45, termYears: 20 };

test('AC-1 quote', () => {
  const q = calculateQuote(input, plan);
  assert.equal(q.annualPremium, 4300);
  assert.equal(q.installmentPremium, 379.83);
  assert.equal(calculateQuote({ ...input, tobaccoUse: true }, plan).annualPremium, 5375);
});
test('AC-2 age 58 refused', () => {
  const q = calculateQuote({ ...input, dateOfBirth: '1968-01-01' }, plan);
  assert.equal(q.ok, false);
  assert.match(q.errors.join(), /above 55/);
});
test('AC-3 nominee shares', () => {
  const n = [50, 30, 30].map((s) => ({ fullName: 'n', dateOfBirth: '1990-01-01', sharePercent: s }));
  assert.match(checkNominees(n, '2026-12-16').join(), /110/);
});
test('AC-5 whole instalments', () => {
  const unpaid = [{ id: 1, dueDate: '2026-01-01', amount: 4300 }, { id: 2, dueDate: '2027-01-01', amount: 4300 }];
  assert.equal(allocatePayment(4000, unpaid, '2026-12-16').ok, false);
  assert.deepEqual(allocatePayment(8600, unpaid, '2026-12-16').installmentIds, [1, 2]);
});
test('AC-6 revival', () => {
  const r = calculateRevival([{ dueDate: '2025-03-01', amount: 4300 }], '2025-09-01');
  assert.deepEqual([r.daysElapsed, r.interestAmount, r.totalAmount, r.healthDeclarationRequired], [184, 195.09, 4495.09, true]);
});
test('AC-7 maturity and BR-11 paid-up', () => {
  assert.equal(maturityValue({ ...policy, yearsOnTime: 20, everLapsed: false }).total, 1950000);
  assert.equal(paidUpValue({ ...policy, yearsPaid: 5 }).total, 306250);
});
test('AC-8 surrender and loan', () => {
  const s = surrenderValue({ ...policy, yearsPaid: 5, premiumsPaidExcludingFirstYear: 17200 });
  assert.deepEqual([s.gsv, s.ssv, s.surrenderValue], [5160, 137812.5, 137812.5]);
  assert.equal(maxLoan(s.surrenderValue), 110250);
});
test('AC-9 death claim and split', () => {
  const c = claimAmount({ stateAtDeath: 'IN_FORCE', sumAssured: 1000000, bonusEarned: 225000, loanOutstanding: 110000,
    dateOfDeath: '2026-12-01', commencementDate: '2021-06-01' });
  assert.equal(c.netPayable, 1115000);
  assert.equal(c.isEarlyClaim, false);
  const out = splitPayout(c.netPayable, [60, 40].map((s, i) => ({ id: i, fullName: 'n', dateOfBirth: '1990-01-01', sharePercent: s })), '2026-12-16');
  assert.deepEqual(out.map((o) => o.amount), [669000, 446000]);
});
