import { z } from 'zod';
import { ok } from '../utils/response.js';
import { planService } from '../services/planService.js';

export const planSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(100),
  planType: z.enum(['ENDOWMENT', 'TERM']),
  minEntryAge: z.coerce.number().int().min(18).max(80),
  maxEntryAge: z.coerce.number().int().min(18).max(85),
  minTerm: z.coerce.number().int().min(1).max(50),
  maxTerm: z.coerce.number().int().min(1).max(60),
  maxMaturityAge: z.coerce.number().int().min(25).max(100),
  minSumAssured: z.coerce.number().positive(),
  maxSumAssured: z.coerce.number().positive(),
  sumAssuredStep: z.coerce.number().int().positive(),
  bonusRatePer1000: z.coerce.number().min(0).default(0),
  graceDays: z.coerce.number().int().min(1).default(30),
  graceDaysMonthly: z.coerce.number().int().min(1).default(15),
  isActive: z.boolean().optional(),
});

export const ratesSchema = z.object({
  rates: z
    .array(
      z.object({
        minAge: z.coerce.number().int().min(18),
        maxAge: z.coerce.number().int().max(90),
        ratePer1000: z.coerce.number().positive(),
      })
    )
    .min(1, 'At least one rate band is required'),
});

export const statusSchema = z.object({
  isActive: z.boolean(),
});

export const planController = {
  async listPublic(_req, res, next) {
    try {
      return ok(res, await planService.listPublic());
    } catch (err) {
      return next(err);
    }
  },
  async list(req, res, next) {
    try {
      return ok(res, await planService.list(req.query));
    } catch (err) {
      return next(err);
    }
  },
  async getById(req, res, next) {
    try {
      return ok(res, await planService.getById(Number(req.params.id)));
    } catch (err) {
      return next(err);
    }
  },
  async create(req, res, next) {
    try {
      return ok(res, await planService.create(req.user.id, req.body), 'Plan created.', 201);
    } catch (err) {
      return next(err);
    }
  },
  async update(req, res, next) {
    try {
      return ok(res, await planService.update(req.user.id, Number(req.params.id), req.body), 'Plan updated.');
    } catch (err) {
      return next(err);
    }
  },
  async updateRates(req, res, next) {
    try {
      return ok(res, await planService.updateRates(req.user.id, Number(req.params.id), req.body.rates), 'Rates updated.');
    } catch (err) {
      return next(err);
    }
  },
  async updateStatus(req, res, next) {
    try {
      return ok(res, await planService.updateStatus(req.user.id, Number(req.params.id), req.body.isActive), 'Plan status updated.');
    } catch (err) {
      return next(err);
    }
  },
};
