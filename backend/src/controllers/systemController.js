import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError, ok } from '../utils/response.js';
import { settingsService } from '../services/settingsService.js';
import { auditService } from '../services/auditService.js';
import { runDailyJob } from '../jobs/dailyJob.js';

export const setBusinessDateSchema = z.object({
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
});

export const systemController = {
  async getBusinessDate(_req, res, next) {
    try {
      const businessDate = await settingsService.getBusinessDate();
      return ok(res, { businessDate, demoMode: env.demoMode });
    } catch (err) {
      return next(err);
    }
  },

  async setBusinessDate(req, res, next) {
    try {
      if (!env.demoMode) {
        throw new AppError(403, 'DEMO_MODE_DISABLED', 'Time Machine is only enabled when DEMO_MODE=true.');
      }
      const current = await settingsService.getBusinessDate();
      const nextDate = req.body.businessDate;
      if (nextDate < current) {
        throw new AppError(422, 'DATE_BACKWARD', `Business date can only move forward (current: ${current}).`);
      }
      await settingsService.setBusinessDate(nextDate);
      await auditService.log(null, req.user.id, 'BUSINESS_DATE_CHANGED', 'settings', 1, {
        from: current,
        to: nextDate,
      });
      return ok(res, { businessDate: nextDate, demoMode: env.demoMode }, 'Business date updated.');
    } catch (err) {
      return next(err);
    }
  },

  async runDailyJob(req, res, next) {
    try {
      const counts = await runDailyJob(req.user.id);
      await auditService.log(null, req.user.id, 'DAILY_JOB_RUN', 'system', 1, counts);
      return ok(res, counts, 'Daily job completed.');
    } catch (err) {
      return next(err);
    }
  },
};
