import { pool } from '../config/db.js';
import { addDays, PER_YEAR } from '../calculations/money.js';
import { graceDaysFor } from '../calculations/statusRules.js';
import { maturityValue, yearlyBonus } from '../calculations/benefitCalculation.js';
import { AppError } from '../utils/response.js';
import { settingsService } from './settingsService.js';
import { scopeService } from './scopeService.js';

export function evaluateMaturityYears({ policy, installments, everLapsed, asOnDate }) {
  const perYear = PER_YEAR[policy.paymentMode];
  const grace = graceDaysFor(
    { graceDays: policy.graceDays, graceDaysMonthly: policy.graceDaysMonthly },
    policy.paymentMode
  );
  const annualBonusAmount =
    policy.planType === 'TERM'
      ? 0
      : yearlyBonus(Number(policy.sumAssured), Number(policy.bonusRatePer1000));

  const years = [];
  let yearsOnTime = 0;

  for (let y = 1; y <= policy.termYears; y += 1) {
    const startIdx = (y - 1) * perYear + 1;
    const endIdx = y * perYear;
    const yearInsts = installments.filter(
      (i) => i.installmentNumber >= startIdx && i.installmentNumber <= endIdx
    );

    const paidOnTime =
      yearInsts.length === perYear &&
      yearInsts.every(
        (i) =>
          i.status === 'PAID' &&
          i.paidDate &&
          i.paidDate <= asOnDate &&
          i.paidDate <= addDays(i.dueDate, grace)
      );

    if (paidOnTime) yearsOnTime += 1;
    years.push({
      year: y,
      paidOnTime,
      bonus: paidOnTime ? annualBonusAmount : 0,
    });
  }

  const mv = maturityValue({
    planType: policy.planType,
    sumAssured: Number(policy.sumAssured),
    bonusRatePer1000: Number(policy.bonusRatePer1000),
    yearsOnTime,
    everLapsed,
  });

  return {
    asOnDate,
    sumAssured: mv.sumAssured,
    years,
    totalBonus: mv.totalBonus,
    terminalBonus: mv.terminalBonus,
    total: mv.total,
    yearsOnTime,
    everLapsed,
  };
}

export const maturityService = {
  async computeForPolicy(conn, policy, asOnDate) {
    const db = conn || pool;
    const [installments] = await db.query(
      `SELECT installmentNumber, dueDate, paidDate, status
       FROM installments
       WHERE policyId = ?
       ORDER BY installmentNumber ASC`,
      [policy.id]
    );

    const [lapseRows] = await db.query(
      `SELECT 1 FROM policyStatusHistory
       WHERE policyId = ? AND toStatus IN ('LAPSED', 'PAID_UP')
       LIMIT 1`,
      [policy.id]
    );

    return evaluateMaturityYears({
      policy,
      installments,
      everLapsed: lapseRows.length > 0,
      asOnDate,
    });
  },

  async getByPolicyId(user, policyId, asOnDateParam) {
    const scope = scopeService.policyScope(user, 'p');
    const [rows] = await pool.query(
      `SELECT p.*, pl.planType, pl.bonusRatePer1000, pl.graceDays, pl.graceDaysMonthly
       FROM policies p
       JOIN plans pl ON pl.id = p.planId
       WHERE p.id = ? AND ${scope.clause}
       LIMIT 1`,
      [policyId, ...scope.params]
    );
    if (!rows.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }

    const policy = rows[0];
    const asOnDate =
      asOnDateParam && /^\d{4}-\d{2}-\d{2}$/.test(asOnDateParam)
        ? asOnDateParam
        : policy.maturityDate || (await settingsService.getBusinessDate());

    return this.computeForPolicy(null, policy, asOnDate);
  },
};
