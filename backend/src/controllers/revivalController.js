import { z } from 'zod';
import { ok } from '../utils/response.js';
import { revivalService } from '../services/revivalService.js';

export const createRevivalSchema = z.object({
  policyId: z.coerce.number().int().positive(),
  healthDeclaration: z.string().max(1000).optional().nullable(),
  healthDeclarationAccepted: z.boolean().optional(),
});

export const decideRevivalSchema = z.object({
  decision: z.enum(['APPROVED', 'DECLINED']),
  reason: z.string().max(300).optional().nullable(),
});

export const payRevivalSchema = z.object({
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(['CASH', 'CHEQUE', 'UPI', 'NET_BANKING']),
  referenceNumber: z.string().max(60).optional().nullable(),
});

export const revivalController = {
  async quote(req, res, next) {
    try {
      const data = await revivalService.getQuote(req.user, Number(req.params.policyId));
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const data = await revivalService.create(req.user, req.body);
      return ok(res, data, 'Revival request submitted.', 201);
    } catch (err) {
      return next(err);
    }
  },

  async list(req, res, next) {
    try {
      const data = await revivalService.list(req.user, req.query);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async decide(req, res, next) {
    try {
      const data = await revivalService.decide(req.user, Number(req.params.id), req.body);
      return ok(res, data, `Revival request ${req.body.decision.toLowerCase()}.`);
    } catch (err) {
      return next(err);
    }
  },

  async payment(req, res, next) {
    try {
      const data = await revivalService.recordPayment(req.user, Number(req.params.id), req.body);
      return ok(res, data, 'Revival payment recorded and policy revived.');
    } catch (err) {
      return next(err);
    }
  },
};
