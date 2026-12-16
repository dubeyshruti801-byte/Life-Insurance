import { z } from 'zod';
import { REPORT_TYPES, reportService } from '../services/reportService.js';
import { AppError, ok } from '../utils/response.js';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD.');
const opt = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());

const reportQuerySchema = z.object({
  from: opt(isoDate),
  to: opt(isoDate),
  planId: opt(z.coerce.number().int().positive()),
  agentId: opt(z.coerce.number().int().positive()),
});

const typeSchema = z.enum(REPORT_TYPES);

function parseParamsAndQuery(req) {
  const fields = {};
  const t = typeSchema.safeParse(req.params.type);
  if (!t.success) {
    fields.type = `Report type must be one of: ${REPORT_TYPES.join(', ')}.`;
  }
  const q = reportQuerySchema.safeParse(req.query);
  if (!q.success) {
    for (const issue of q.error.issues) {
      const k = issue.path.join('.') || '_query';
      if (!fields[k]) fields[k] = issue.message;
    }
  }
  if (Object.keys(fields).length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the report filters.', fields);
  }
  return { type: t.data, filters: q.data };
}

export const reportController = {
  async get(req, res) {
    const { type, filters } = parseParamsAndQuery(req);
    const data = await reportService.generate(type, filters, req.user);
    return ok(res, data);
  },

  async exportCsv(req, res) {
    const { type, filters } = parseParamsAndQuery(req);
    const { filename, csv } = await reportService.exportCsv(type, filters, req.user);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  },
};
