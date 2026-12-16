export class AppError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function ok(res, data = null, message = '', status = 200) {
  return res.status(status).json({ success: true, data, message });
}

export function fail(res, status, code, message, fields = {}) {
  return res.status(status).json({
    success: false,
    error: { code, message, fields },
  });
}

export function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const offset = (page - 1) * limit;
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  return { page, limit, offset, search };
}

export function formatCode(prefix, id) {
  return `${prefix}${String(id).padStart(6, '0')}`;
}
