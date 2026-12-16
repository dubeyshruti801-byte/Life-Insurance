import { pool } from '../config/db.js';
import { AppError } from '../utils/response.js';
import { scopeService } from './scopeService.js';

export const timelineService = {
  /**
   * Returns policy status transition history in chronological order,
   * enforced by role-based policy ownership scope.
   */
  async getTimeline(policyId, user) {
    const scope = scopeService.policyScope(user, 'p');
    const [policyRows] = await pool.query(
      `SELECT p.id, p.policyNumber, p.status
       FROM policies p
       WHERE p.id = ? AND ${scope.clause}
       LIMIT 1`,
      [policyId, ...scope.params]
    );

    if (!policyRows.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }

    const [rows] = await pool.query(
      `SELECT h.id, h.fromStatus, h.toStatus, h.reason, h.businessDate, h.changedAt,
              COALESCE(u.fullName, 'System') AS userName
       FROM policyStatusHistory h
       LEFT JOIN users u ON u.id = h.changedBy
       WHERE h.policyId = ?
       ORDER BY h.businessDate ASC, h.id ASC`,
      [policyId]
    );

    return { items: rows };
  },
};
