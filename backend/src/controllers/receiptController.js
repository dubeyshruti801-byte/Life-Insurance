import { z } from 'zod';
import { ok } from '../utils/response.js';
import { receiptService } from '../services/receiptService.js';

export const createReceiptSchema = z.object({
  policyId: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(['CASH', 'CHEQUE', 'UPI', 'NET_BANKING']),
  referenceNumber: z.string().max(60).optional().nullable(),
});

export const reverseReceiptSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a reason for reversal (at least 3 characters).').max(300),
});

export const receiptController = {
  async create(req, res, next) {
    try {
      const data = await receiptService.recordPayment(req.user, req.body);
      return ok(res, data, 'Payment recorded successfully.', 201);
    } catch (err) {
      return next(err);
    }
  },

  async list(req, res, next) {
    try {
      const data = await receiptService.list(req.user, req.query);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const data = await receiptService.getById(req.user, Number(req.params.id));
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async reverse(req, res, next) {
    try {
      const data = await receiptService.reverse(req.user, Number(req.params.id), req.body);
      return ok(res, data, 'Receipt reversed and instalments reopened.');
    } catch (err) {
      return next(err);
    }
  },
};
