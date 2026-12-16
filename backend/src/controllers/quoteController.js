import { z } from 'zod';
import { ok } from '../utils/response.js';
import { quoteService } from '../services/quoteService.js';

export const quoteSchema = z.object({
  planId: z.coerce.number().int().positive(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  sumAssured: z.coerce.number().positive(),
  termYears: z.coerce.number().int().positive(),
  paymentMode: z.enum(['YEARLY', 'HALF_YEARLY', 'QUARTERLY', 'MONTHLY']),
  tobaccoUse: z.boolean().default(false),
});

export const quoteController = {
  async calculatePublic(req, res, next) {
    try {
      const data = await quoteService.calculate(req.body);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },
  async calculate(req, res, next) {
    try {
      const data = await quoteService.calculate(req.body);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },
};
