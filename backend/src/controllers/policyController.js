import { ok } from '../utils/response.js';
import { policyService } from '../services/policyService.js';

export const policyController = {
  async list(req, res, next) {
    try {
      return ok(res, await policyService.list(req.user, req.query));
    } catch (err) {
      return next(err);
    }
  },
  async getById(req, res, next) {
    try {
      return ok(res, await policyService.getById(req.user, Number(req.params.id)));
    } catch (err) {
      return next(err);
    }
  },
  async schedule(req, res, next) {
    try {
      return ok(res, await policyService.schedule(req.user, Number(req.params.id), req.query));
    } catch (err) {
      return next(err);
    }
  },
  async receipts(req, res, next) {
    try {
      return ok(res, await policyService.receipts(req.user, Number(req.params.id)));
    } catch (err) {
      return next(err);
    }
  },
};
