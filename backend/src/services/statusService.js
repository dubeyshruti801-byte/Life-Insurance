import { canMove } from '../calculations/statusRules.js';
import { AppError } from '../utils/response.js';
import { auditService } from './auditService.js';
import { settingsService } from './settingsService.js';

export const statusService = {
  async changeStatus(conn, policyId, toStatus, reason, userId = null) {
    const [rows] = await conn.query('SELECT id, status FROM policies WHERE id = ? FOR UPDATE', [policyId]);
    if (!rows.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }
    const fromStatus = rows[0].status;
    if (!canMove(fromStatus, toStatus)) {
      throw new AppError(
        422,
        'INVALID_STATUS_TRANSITION',
        `Cannot change policy status from ${fromStatus} to ${toStatus}.`
      );
    }

    await conn.query('UPDATE policies SET status = ? WHERE id = ?', [toStatus, policyId]);
    const businessDate = await settingsService.getBusinessDate(conn);

    await conn.query(
      `INSERT INTO policyStatusHistory (policyId, fromStatus, toStatus, reason, changedBy, businessDate)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [policyId, fromStatus, toStatus, reason, userId, businessDate]
    );

    await auditService.log(conn, userId, 'POLICY_STATUS_CHANGE', 'policy', policyId, {
      fromStatus,
      toStatus,
      reason,
      businessDate,
    });

    return { policyId, fromStatus, toStatus, businessDate };
  },
};
