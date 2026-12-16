import { pool } from '../config/db.js';
import { ok, parsePagination } from '../utils/response.js';
import { scopeService } from '../services/scopeService.js';

export const proposerController = {
  async list(req, res, next) {
    try {
      const { page, limit, offset, search } = parsePagination(req.query);
      const scope = scopeService.proposerScope(req.user, 'prp');
      const where = [scope.clause];
      const params = [...scope.params];

      if (search) {
        where.push('(prp.fullName LIKE ? OR prp.mobile LIKE ? OR prp.email LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like);
      }

      const whereSql = where.join(' AND ');
      const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM proposers prp WHERE ${whereSql}`, params);
      const [rows] = await pool.query(
        `SELECT prp.id, prp.userId, prp.agentId, prp.fullName, prp.dateOfBirth, prp.gender, prp.mobile, prp.email,
                prp.occupation, prp.tobaccoUse,
                (SELECT COUNT(*) FROM policies p WHERE p.proposerId = prp.id) AS policyCount
         FROM proposers prp
         WHERE ${whereSql}
         ORDER BY prp.id DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      return ok(res, { items: rows, total: countRow.total, page, limit });
    } catch (err) {
      return next(err);
    }
  },
};
