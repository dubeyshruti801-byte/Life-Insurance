import { z } from 'zod';
import { dashboardService } from '../services/dashboardService.js';
import { AppError, ok } from '../utils/response.js';

const monthQuerySchema = z.object({
  month: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.')
      .optional()
  ),
});

function parseMonth(raw) {
  const res = monthQuerySchema.safeParse(raw);
  if (!res.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid month filter.', {
      month: res.error.issues[0]?.message || 'Invalid month format.',
    });
  }
  return res.data.month;
}

export const dashboardController = {
  async get(req, res) {
    const month = parseMonth(req.query);
    const data = await dashboardService.getDashboard(month, req.user);
    return ok(res, data);
  },

  async summary(req, res) {
    const month = parseMonth(req.query);
    const data = await dashboardService.getDashboard(month, req.user);
    return ok(res, data);
  },
};
