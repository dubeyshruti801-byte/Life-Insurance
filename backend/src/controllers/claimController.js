import { z } from 'zod';
import { ok } from '../utils/response.js';
import { claimService } from '../services/claimService.js';

export const createClaimSchema = z.object({
  policyId: z.coerce.number().int().positive(),
  dateOfDeath: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  causeCategory: z.enum(['NATURAL', 'ILLNESS', 'ACCIDENT', 'SUICIDE', 'OTHER']),
  causeOfDeath: z.string().trim().min(3, 'Describe the cause of death').max(300),
});

export const decideClaimSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reason: z.string().max(500).optional().nullable(),
  reviewNote: z.string().max(500).optional().nullable(),
  investigated: z.boolean().optional(),
});

export const markNomineeSchema = z.object({
  isDeceased: z.boolean().default(true),
});

export const claimController = {
  documents(req, res) {
    return ok(res, claimService.documents(req.query.causeCategory));
  },

  async create(req, res, next) {
    try {
      const data = await claimService.create(req.user, req.body);
      return ok(res, data, 'Death claim registered.', 201);
    } catch (err) {
      return next(err);
    }
  },

  async list(req, res, next) {
    try {
      const data = await claimService.list(req.user, req.query);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const data = await claimService.getById(req.user, Number(req.params.id));
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async decide(req, res, next) {
    try {
      const data = await claimService.decide(req.user, Number(req.params.id), req.body);
      return ok(res, data, `Claim ${req.body.decision.toLowerCase()}.`);
    } catch (err) {
      return next(err);
    }
  },

  async markNomineeDeceased(req, res, next) {
    try {
      const data = await claimService.markNomineeDeceased(
        req.user,
        Number(req.params.nomineeId),
        req.body?.isDeceased ?? true
      );
      return ok(res, data, 'Nominee status updated.');
    } catch (err) {
      return next(err);
    }
  },
};
