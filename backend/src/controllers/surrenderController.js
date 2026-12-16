import { z } from 'zod';
import { surrenderService } from '../services/surrenderService.js';
import { AppError, ok } from '../utils/response.js';

const positiveId = z.coerce.number().int().positive('Must be a positive integer.');

const opt = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());

const listQuerySchema = z.object({
  policyId: opt(z.coerce.number().int().positive()),
  status: opt(z.enum(['PENDING', 'APPROVED', 'REJECTED'])),
  page: opt(z.coerce.number().int().positive()),
  limit: opt(z.coerce.number().int().positive().max(100)),
  search: opt(z.string().max(120)),
});

function parseOrThrow(schema, raw, fieldKey) {
  const res = schema.safeParse(raw);
  if (!res.success) {
    const fields = {};
    for (const issue of res.error.issues) {
      const k = issue.path.join('.') || fieldKey || '_form';
      if (!fields[k]) fields[k] = issue.message;
    }
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
  }
  return res.data;
}

export const surrenderController = {
  async value(req, res) {
    const policyId = parseOrThrow(positiveId, req.params.policyId, 'policyId');
    const data = await surrenderService.getValue(policyId, req.user);
    return ok(res, data);
  },

  async create(req, res) {
    const data = await surrenderService.createRequest(req.body, req.user);
    return ok(res, data, 'Surrender request submitted.', 201);
  },

  async list(req, res) {
    const query = parseOrThrow(listQuerySchema, req.query, '_query');
    const data = await surrenderService.listRequests(query, req.user);
    return ok(res, data);
  },

  async decide(req, res) {
    const id = parseOrThrow(positiveId, req.params.id, 'id');
    const data = await surrenderService.decideRequest(id, req.body, req.user);
    return ok(res, data, `Surrender request ${data.status.toLowerCase()}.`);
  },
};
