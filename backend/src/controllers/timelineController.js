import { z } from 'zod';
import { timelineService } from '../services/timelineService.js';
import { AppError, ok } from '../utils/response.js';

const idSchema = z.coerce.number().int().positive('Policy ID must be a positive integer.');

export const timelineController = {
  async get(req, res) {
    const parsed = idSchema.safeParse(req.params.policyId);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid policy ID.', {
        policyId: parsed.error.issues[0]?.message || 'Invalid policy ID.',
      });
    }
    const data = await timelineService.getTimeline(parsed.data, req.user);
    return ok(res, data);
  },
};
