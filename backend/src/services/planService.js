import { pool, withTransaction } from '../config/db.js';
import { AppError } from '../utils/response.js';
import { auditService } from './auditService.js';

export function validateRatesNoOverlap(rates = []) {
  const sorted = [...rates].sort((a, b) => a.minAge - b.minAge);
  for (let i = 0; i < sorted.length; i += 1) {
    if (sorted[i].minAge > sorted[i].maxAge) {
      return `Invalid age band ${sorted[i].minAge}-${sorted[i].maxAge}: minAge cannot exceed maxAge.`;
    }
    if (i > 0 && sorted[i].minAge <= sorted[i - 1].maxAge) {
      return `Overlapping age bands: ${sorted[i - 1].minAge}-${sorted[i - 1].maxAge} and ${sorted[i].minAge}-${sorted[i].maxAge}.`;
    }
  }
  return null;
}

export const planService = {
  async listPublic() {
    const [plans] = await pool.query(
      `SELECT id, code, name, planType, minEntryAge, maxEntryAge, minTerm, maxTerm, maxMaturityAge,
              minSumAssured, maxSumAssured, sumAssuredStep, bonusRatePer1000, graceDays, graceDaysMonthly, isActive
       FROM plans WHERE isActive = TRUE ORDER BY id ASC`
    );
    const [rates] = await pool.query('SELECT id, planId, minAge, maxAge, ratePer1000 FROM planRates ORDER BY minAge ASC');
    return {
      items: plans.map((p) => ({
        ...p,
        minSumAssured: Number(p.minSumAssured),
        maxSumAssured: Number(p.maxSumAssured),
        bonusRatePer1000: Number(p.bonusRatePer1000),
        isActive: Boolean(p.isActive),
        rates: rates
          .filter((r) => r.planId === p.id)
          .map((r) => ({ ...r, ratePer1000: Number(r.ratePer1000) })),
      })),
    };
  },

  async list(query = {}) {
    const where = query.activeOnly === 'true' ? 'WHERE isActive = TRUE' : '';
    const [plans] = await pool.query(`SELECT * FROM plans ${where} ORDER BY id ASC`);
    return {
      items: plans.map((p) => ({
        ...p,
        minSumAssured: Number(p.minSumAssured),
        maxSumAssured: Number(p.maxSumAssured),
        bonusRatePer1000: Number(p.bonusRatePer1000),
        isActive: Boolean(p.isActive),
      })),
    };
  },

  async getById(id, conn = null) {
    const db = conn || pool;
    const [plans] = await db.query('SELECT * FROM plans WHERE id = ? LIMIT 1', [id]);
    if (!plans.length) {
      throw new AppError(404, 'PLAN_NOT_FOUND', 'Plan not found.');
    }
    const [rates] = await db.query(
      'SELECT id, planId, minAge, maxAge, ratePer1000 FROM planRates WHERE planId = ? ORDER BY minAge ASC',
      [id]
    );
    const p = plans[0];
    return {
      ...p,
      minSumAssured: Number(p.minSumAssured),
      maxSumAssured: Number(p.maxSumAssured),
      bonusRatePer1000: Number(p.bonusRatePer1000),
      isActive: Boolean(p.isActive),
      rates: rates.map((r) => ({ ...r, ratePer1000: Number(r.ratePer1000) })),
    };
  },

  async create(actorId, data) {
    const [res] = await pool.query(
      `INSERT INTO plans (code, name, planType, minEntryAge, maxEntryAge, minTerm, maxTerm, maxMaturityAge,
        minSumAssured, maxSumAssured, sumAssuredStep, bonusRatePer1000, graceDays, graceDaysMonthly, isActive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.code.trim().toUpperCase(),
        data.name.trim(),
        data.planType,
        data.minEntryAge,
        data.maxEntryAge,
        data.minTerm,
        data.maxTerm,
        data.maxMaturityAge,
        data.minSumAssured,
        data.maxSumAssured,
        data.sumAssuredStep,
        data.bonusRatePer1000,
        data.graceDays,
        data.graceDaysMonthly,
        data.isActive ?? true,
      ]
    );
    await auditService.log(null, actorId, 'PLAN_CREATED', 'plan', res.insertId, { code: data.code });
    return this.getById(res.insertId);
  },

  async update(actorId, id, data) {
    await this.getById(id);
    await pool.query(
      `UPDATE plans SET code=?, name=?, planType=?, minEntryAge=?, maxEntryAge=?, minTerm=?, maxTerm=?,
        maxMaturityAge=?, minSumAssured=?, maxSumAssured=?, sumAssuredStep=?, bonusRatePer1000=?,
        graceDays=?, graceDaysMonthly=?, isActive=?
       WHERE id=?`,
      [
        data.code.trim().toUpperCase(),
        data.name.trim(),
        data.planType,
        data.minEntryAge,
        data.maxEntryAge,
        data.minTerm,
        data.maxTerm,
        data.maxMaturityAge,
        data.minSumAssured,
        data.maxSumAssured,
        data.sumAssuredStep,
        data.bonusRatePer1000,
        data.graceDays,
        data.graceDaysMonthly,
        data.isActive ?? true,
        id,
      ]
    );
    await auditService.log(null, actorId, 'PLAN_UPDATED', 'plan', id, { code: data.code });
    return this.getById(id);
  },

  async updateRates(actorId, id, rates) {
    await this.getById(id);
    const err = validateRatesNoOverlap(rates);
    if (err) {
      throw new AppError(400, 'OVERLAPPING_RATES', err, { rates: err });
    }

    return withTransaction(async (conn) => {
      await conn.query('DELETE FROM planRates WHERE planId = ?', [id]);
      for (const r of rates) {
        await conn.query('INSERT INTO planRates (planId, minAge, maxAge, ratePer1000) VALUES (?, ?, ?, ?)', [
          id,
          r.minAge,
          r.maxAge,
          r.ratePer1000,
        ]);
      }
      await auditService.log(conn, actorId, 'PLAN_RATES_UPDATED', 'plan', id, { count: rates.length });
      return this.getById(id, conn);
    });
  },

  async updateStatus(actorId, id, isActive) {
    await this.getById(id);
    await pool.query('UPDATE plans SET isActive = ? WHERE id = ?', [Boolean(isActive), id]);
    await auditService.log(null, actorId, 'PLAN_STATUS_UPDATED', 'plan', id, { isActive: Boolean(isActive) });
    return this.getById(id);
  },
};
