import { pool } from '../config/db.js';
import { fullYearsPaid } from '../calculations/statusRules.js';
import { AppError, parsePagination } from '../utils/response.js';
import { scopeService } from './scopeService.js';
import { settingsService } from './settingsService.js';

function maskPan(pan) {
  if (!pan || pan.length < 10) return pan || '';
  return `${pan.slice(0, 2)}XXXXX${pan.slice(7)}`;
}

export const policyService = {
  async list(user, query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const scope = scopeService.policyScope(user, 'p');
    const where = [scope.clause];
    const params = [...scope.params];

    if (query.status) {
      where.push('p.status = ?');
      params.push(query.status);
    }
    if (query.planId) {
      where.push('p.planId = ?');
      params.push(Number(query.planId));
    }
    if (search) {
      where.push('(p.policyNumber LIKE ? OR prp.fullName LIKE ? OR pl.name LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM policies p
       JOIN proposers prp ON prp.id = p.proposerId
       JOIN plans pl ON pl.id = p.planId
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT p.*, prp.fullName AS proposerName, prp.mobile AS proposerMobile, prp.pan AS proposerPan,
              pl.name AS planName, pl.planType, ag.fullName AS agentName
       FROM policies p
       JOIN proposers prp ON prp.id = p.proposerId
       JOIN plans pl ON pl.id = p.planId
       LEFT JOIN users ag ON ag.id = p.agentId
       WHERE ${whereSql}
       ORDER BY p.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map((r) => ({
        ...r,
        proposerPan: maskPan(r.proposerPan),
        sumAssured: Number(r.sumAssured),
        annualPremium: Number(r.annualPremium),
        installmentPremium: Number(r.installmentPremium),
        paidUpSumAssured: r.paidUpSumAssured !== null ? Number(r.paidUpSumAssured) : null,
      })),
      total: countRow.total,
      page,
      limit,
    };
  },

  async getById(user, policyId) {
    const scope = scopeService.policyScope(user, 'p');
    const [rows] = await pool.query(
      `SELECT p.*, pl.name AS planName, pl.planType,
              prp.id AS propId, prp.fullName AS propFullName, prp.dateOfBirth AS propDob,
              prp.gender AS propGender, prp.mobile AS propMobile, prp.email AS propEmail,
              prp.pan AS propPan, prp.address AS propAddress, prp.occupation AS propOccupation,
              prp.tobaccoUse AS propTobacco
       FROM policies p
       JOIN plans pl ON pl.id = p.planId
       JOIN proposers prp ON prp.id = p.proposerId
       WHERE p.id = ? AND ${scope.clause}
       LIMIT 1`,
      [policyId, ...scope.params]
    );

    if (!rows.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }

    const r = rows[0];
    const [nominees] = await pool.query('SELECT * FROM nominees WHERE proposalId = ? ORDER BY id ASC', [r.proposalId]);
    const [installments] = await pool.query(
      `SELECT id, installmentNumber, dueDate, amount, status FROM installments WHERE policyId = ? ORDER BY installmentNumber ASC`,
      [policyId]
    );

    const businessDate = await settingsService.getBusinessDate();
    const dueList = installments.filter((i) => i.status === 'DUE');
    const nextDueRow = dueList[0] || null;
    const overdueCount = dueList.filter((i) => i.dueDate < businessDate).length;
    const paidCount = installments.filter((i) => i.status === 'PAID').length;

    return {
      id: r.id,
      policyNumber: r.policyNumber,
      proposalId: r.proposalId,
      proposerId: r.proposerId,
      planId: r.planId,
      agentId: r.agentId,
      sumAssured: Number(r.sumAssured),
      termYears: r.termYears,
      paymentMode: r.paymentMode,
      annualPremium: Number(r.annualPremium),
      installmentPremium: Number(r.installmentPremium),
      commencementDate: r.commencementDate,
      maturityDate: r.maturityDate,
      status: r.status,
      paidUpSumAssured: r.paidUpSumAssured !== null ? Number(r.paidUpSumAssured) : null,
      lastRevivalDate: r.lastRevivalDate,
      plan: {
        name: r.planName,
        planType: r.planType,
      },
      proposer: {
        id: r.propId,
        fullName: r.propFullName,
        dateOfBirth: r.propDob,
        gender: r.propGender,
        mobile: r.propMobile,
        email: r.propEmail,
        pan: maskPan(r.propPan),
        address: r.propAddress,
        occupation: r.propOccupation,
        tobaccoUse: Boolean(r.propTobacco),
      },
      nominees: nominees.map((n) => ({
        ...n,
        sharePercent: Number(n.sharePercent),
        isDeceased: Boolean(n.isDeceased),
      })),
      nextDue: nextDueRow
        ? { dueDate: nextDueRow.dueDate, amount: Number(nextDueRow.amount) }
        : null,
      overdueCount,
      yearsPaid: fullYearsPaid(paidCount, r.paymentMode),
    };
  },

  async schedule(user, policyId, query = {}) {
    const scope = scopeService.policyScope(user, 'p');
    const [pol] = await pool.query(`SELECT p.id FROM policies p WHERE p.id = ? AND ${scope.clause} LIMIT 1`, [
      policyId,
      ...scope.params,
    ]);
    if (!pol.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }

    const where = ['i.policyId = ?'];
    const params = [policyId];
    if (query.status && ['DUE', 'PAID'].includes(query.status)) {
      where.push('i.status = ?');
      params.push(query.status);
    }

    const [rows] = await pool.query(
      `SELECT i.*, r.receiptNumber
       FROM installments i
       LEFT JOIN receipts r ON r.id = i.receiptId
       WHERE ${where.join(' AND ')}
       ORDER BY i.installmentNumber ASC`,
      params
    );

    return {
      items: rows.map((row) => ({ ...row, amount: Number(row.amount) })),
    };
  },

  async receipts(user, policyId) {
    const scope = scopeService.policyScope(user, 'p');
    const [pol] = await pool.query(`SELECT p.id FROM policies p WHERE p.id = ? AND ${scope.clause} LIMIT 1`, [
      policyId,
      ...scope.params,
    ]);
    if (!pol.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }

    const [rows] = await pool.query(
      `SELECT r.*, u.fullName AS createdByName
       FROM receipts r
       LEFT JOIN users u ON u.id = r.createdBy
       WHERE r.policyId = ?
       ORDER BY r.id DESC`,
      [policyId]
    );
    return {
      items: rows.map((r) => ({ ...r, amount: Number(r.amount) })),
    };
  },
};
