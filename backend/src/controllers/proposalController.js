import { z } from 'zod';
import { ok } from '../utils/response.js';
import { proposalService } from '../services/proposalService.js';

export const createProposalSchema = z.object({
  proposer: z.object({
    fullName: z.string().trim().min(2).max(120),
    dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
    mobile: z.string().regex(/^[0-9]{10}$/, 'Mobile must be 10 digits'),
    email: z.string().email().max(160).optional().nullable().or(z.literal('')),
    pan: z.string().regex(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/, 'Invalid PAN format (e.g. ABCDE1234F)'),
    address: z.string().trim().min(5).max(400),
    occupation: z.string().trim().min(2).max(100),
    tobaccoUse: z.boolean().default(false),
  }),
  planId: z.coerce.number().int().positive(),
  sumAssured: z.coerce.number().positive(),
  termYears: z.coerce.number().int().positive(),
  paymentMode: z.enum(['YEARLY', 'HALF_YEARLY', 'QUARTERLY', 'MONTHLY']),
  agentId: z.coerce.number().int().positive().optional().nullable(),
  nominees: z
    .array(
      z.object({
        fullName: z.string().trim().min(2).max(120),
        relation: z.string().trim().min(2).max(40),
        dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
        sharePercent: z.coerce.number().positive().max(100),
        appointeeName: z.string().max(120).optional().nullable(),
        appointeeRelation: z.string().max(40).optional().nullable(),
      })
    )
    .min(1)
    .max(3),
});

export const decideProposalSchema = z.object({
  decision: z.enum(['APPROVED', 'DECLINED']),
  declineReason: z.string().max(300).optional().nullable(),
});

export const firstReceiptSchema = z.object({
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(['CASH', 'CHEQUE', 'UPI', 'NET_BANKING']),
  referenceNumber: z.string().max(60).optional().nullable(),
});

export const proposalController = {
  async create(req, res, next) {
    try {
      const data = await proposalService.create(req.user, req.body);
      return ok(res, data, 'Proposal created.', 201);
    } catch (err) {
      return next(err);
    }
  },
  async list(req, res, next) {
    try {
      return ok(res, await proposalService.list(req.user, req.query));
    } catch (err) {
      return next(err);
    }
  },
  async getById(req, res, next) {
    try {
      return ok(res, await proposalService.getById(req.user, Number(req.params.id)));
    } catch (err) {
      return next(err);
    }
  },
  async decide(req, res, next) {
    try {
      const data = await proposalService.decide(req.user, Number(req.params.id), req.body);
      return ok(res, data, `Proposal ${req.body.decision.toLowerCase()}.`);
    } catch (err) {
      return next(err);
    }
  },
  async firstReceipt(req, res, next) {
    try {
      const data = await proposalService.firstReceipt(req.user, Number(req.params.id), req.body);
      return ok(res, data, 'First premium receipt recorded.', 201);
    } catch (err) {
      return next(err);
    }
  },
  async issue(req, res, next) {
    try {
      const data = await proposalService.issue(req.user, Number(req.params.id));
      return ok(res, data, 'Policy issued.');
    } catch (err) {
      return next(err);
    }
  },
};
