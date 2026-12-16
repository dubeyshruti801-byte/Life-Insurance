import { pool } from '../config/db.js';
import { addDays, daysBetween } from '../calculations/money.js';
import { graceDaysFor } from '../calculations/statusRules.js';
import { settingsService } from './settingsService.js';
import { scopeService } from './scopeService.js';
import { parsePagination } from '../utils/response.js';

export function computeOverdueInfo(installment, businessDate) {
  if (installment.status === 'PAID') {
    return { daysOverdue: 0, lapseRisk: 'NONE' };
  }
  if (businessDate <= installment.dueDate) {
    return { daysOverdue: 0, lapseRisk: 'NONE' };
  }
  const daysOverdue = daysBetween(installment.dueDate, businessDate);
  const grace = graceDaysFor(
    { graceDays: installment.graceDays, graceDaysMonthly: installment.graceDaysMonthly },
    installment.paymentMode
  );
  const graceEnd = addDays(installment.dueDate, grace);
  const lapseRisk = businessDate <= graceEnd ? 'IN_GRACE' : 'PAST_GRACE';
  return { daysOverdue, lapseRisk };
}

export const installmentService = {
  async list(user, query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const businessDate = await settingsService.getBusinessDate();
    const scope = scopeService.policyScope(user, 'p');

    const where = [scope.clause];
    const params = [...scope.params];

    if (query.from) {
      where.push('i.dueDate >= ?');
      params.push(query.from);
    }
    if (query.to) {
      where.push('i.dueDate <= ?');
      params.push(query.to);
    }
    if (query.status && ['DUE', 'PAID'].includes(query.status)) {
      where.push('i.status = ?');
      params.push(query.status);
    }
    if (query.planId) {
      where.push('p.planId = ?');
      params.push(Number(query.planId));
    }
    if (query.mode && ['YEARLY', 'HALF_YEARLY', 'QUARTERLY', 'MONTHLY'].includes(query.mode)) {
      where.push('p.paymentMode = ?');
      params.push(query.mode);
    }
    if (query.agentId) {
      where.push('p.agentId = ?');
      params.push(Number(query.agentId));
    }
    if (search) {
      where.push('(p.policyNumber LIKE ? OR prp.fullName LIKE ? OR pl.name LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM installments i
       JOIN policies p ON p.id = i.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       JOIN plans pl ON pl.id = p.planId
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT i.id, i.policyId, i.installmentNumber, i.dueDate, i.amount, i.status, i.paidDate, i.receiptId,
              p.policyNumber, p.paymentMode, p.status AS policyStatus,
              prp.fullName AS proposerName, prp.mobile AS proposerMobile,
              pl.name AS planName, pl.graceDays, pl.graceDaysMonthly,
              ag.fullName AS agentName
       FROM installments i
       JOIN policies p ON p.id = i.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       JOIN plans pl ON pl.id = p.planId
       LEFT JOIN users ag ON ag.id = p.agentId
       WHERE ${whereSql}
       ORDER BY i.dueDate ASC, i.installmentNumber ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const items = rows.map((row) => {
      const { daysOverdue, lapseRisk } = computeOverdueInfo(row, businessDate);
      return {
        id: row.id,
        policyId: row.policyId,
        installmentNumber: row.installmentNumber,
        policyNumber: row.policyNumber,
        policyStatus: row.policyStatus,
        proposerName: row.proposerName,
        proposerMobile: row.proposerMobile,
        planName: row.planName,
        paymentMode: row.paymentMode,
        agentName: row.agentName || '—',
        dueDate: row.dueDate,
        amount: Number(row.amount),
        status: row.status,
        paidDate: row.paidDate,
        daysOverdue,
        lapseRisk,
      };
    });

    return {
      items,
      total: countRow.total,
      page,
      limit,
      businessDate,
    };
  },
};
