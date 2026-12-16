import { AppError, fail } from '../utils/response.js';

export function notFound(req, res) {
  return fail(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found.`);
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return fail(res, err.status, err.code, err.message, err.fields);
  }
  if (err?.code === 'ER_DUP_ENTRY') {
    return fail(res, 409, 'DUPLICATE_ENTRY', 'A record with these details already exists.');
  }
  console.error(err);
  return fail(res, 500, 'INTERNAL_ERROR', 'Something went wrong on the server.');
}
