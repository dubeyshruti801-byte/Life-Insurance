import { ok } from '../utils/response.js';
import { maturityService } from '../services/maturityService.js';

export const maturityController = {
  async get(req, res, next) {
    try {
      const data = await maturityService.getByPolicyId(
        req.user,
        Number(req.params.policyId),
        req.query.asOnDate
      );
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },
};
