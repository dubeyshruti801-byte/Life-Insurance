import { z } from 'zod';
import { ok } from '../utils/response.js';
import { accessRequestService } from '../services/accessRequestService.js';

export const createAccessRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().email('Enter a valid email address').max(160),
  mobile: z.string().regex(/^[0-9]{10}$/, 'Mobile must be 10 digits'),
  requestedRole: z.enum(['AGENT', 'CUSTOMER']),
  message: z.string().max(500).optional().nullable(),
});

export const decideAccessRequestSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  role: z.enum(['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER']).optional(),
  temporaryPassword: z.string().optional(),
});

export const accessRequestController = {
  async create(req, res, next) {
    try {
      const data = await accessRequestService.create(req.body);
      return ok(res, data, 'Access request submitted. An administrator will review it shortly.', 201);
    } catch (err) {
      return next(err);
    }
  },

  async list(req, res, next) {
    try {
      const data = await accessRequestService.list(req.query);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async decide(req, res, next) {
    try {
      const data = await accessRequestService.decide(req.user.id, Number(req.params.id), req.body);
      return ok(res, data, `Access request ${req.body.decision.toLowerCase()}.`);
    } catch (err) {
      return next(err);
    }
  },
};
