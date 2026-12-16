import { ok } from '../utils/response.js';
import { installmentService } from '../services/installmentService.js';

export const installmentController = {
  async list(req, res, next) {
    try {
      const data = await installmentService.list(req.user, req.query);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },
};
