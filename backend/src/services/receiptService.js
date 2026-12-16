import { pool, withTransaction } from '../config/db.js';
import { allocatePayment } from '../calculations/paymentRules.js';
import { AppError, formatCode, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';
import { settingsService } from './settingsService.js';
import { scopeService } from './scopeService.js';

export const receiptService = {
  async recordPayment(user, { policyId, amount, paymentMethod, referenceNumber }) {
    if (paymentMethod !== 'CASH' && (!referenceNumber || !referenceNumber.trim())) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Reference number is required for non-cash payments.', {
        referenceNumber: 'Reference number is required unless payment method is CASH.',
      });
    }

    return withTransaction(async (conn) => {
      const scope = scopeService.policyScope(user, 'p');
      const [policies] = await conn.query(
        `SELECT p.id, p.policyNumber, p.status, p.installmentPremium
         FROM policies p
         WHERE p.id = ? AND ${scope.clause}
         FOR UPDATE`,
        [policyId, ...scope.params]
      );

      if (!policies.length) {
        throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
      }

      const policy = policies[0];
      if (policy.status !== 'IN_FORCE') {
        throw new AppError(
          422,
          'POLICY_NOT_IN_FORCE',
          policy.status === 'LAPSED'
            ? 'Policy is lapsed. Please submit a revival request instead of a renewal payment.'
            : `Cannot collect renewal payment when policy status is ${policy.status}.`
        );
      }

      const [unpaid] = await conn.query(
        `SELECT id, installmentNumber, dueDate, amount
         FROM installments
         WHERE policyId = ? AND status = 'DUE'
         ORDER BY installmentNumber ASC
         FOR UPDATE`,
        [policyId]
      );

      if (!unpaid.length) {
        throw new AppError(422, 'NO_DUE_INSTALLMENTS', 'All instalments on this policy are already paid.');
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const alloc = allocatePayment(amount, unpaid, businessDate);
      if (!alloc.ok) {
        throw new AppError(422, 'INVALID_PAYMENT_AMOUNT', alloc.error);
      }

      const [recRes] = await conn.query(
        `INSERT INTO receipts (receiptNumber, policyId, receiptType, amount, paymentMethod, referenceNumber, receiptDate, createdBy)
         VALUES ('TEMP', ?, 'RENEWAL', ?, ?, ?, ?, ?)`,
        [policyId, amount, paymentMethod, referenceNumber?.trim() || null, businessDate, user.id]
      );
      const receiptId = recRes.insertId;
      const receiptNumber = formatCode('RC', receiptId);
      await conn.query('UPDATE receipts SET receiptNumber = ? WHERE id = ?', [receiptNumber, receiptId]);

      for (const instId of alloc.installmentIds) {
        await conn.query('INSERT INTO receiptAllocations (receiptId, installmentId) VALUES (?, ?)', [
          receiptId,
          instId,
        ]);
        await conn.query('UPDATE installments SET status = ?, paidDate = ?, receiptId = ? WHERE id = ?', [
          'PAID',
          businessDate,
          receiptId,
          instId,
        ]);
      }

      await auditService.log(conn, user.id, 'RECEIPT_RECORDED', 'receipt', receiptId, {
        receiptNumber,
        policyId,
        amount,
        paymentMethod,
        installmentIds: alloc.installmentIds,
        businessDate,
      });

      return {
        id: receiptId,
        receiptNumber,
        policyId,
        policyNumber: policy.policyNumber,
        receiptType: 'RENEWAL',
        amount: Number(amount),
        paymentMethod,
        referenceNumber: referenceNumber?.trim() || null,
        receiptDate: businessDate,
        installmentIds: alloc.installmentIds,
      };
    });
  },

  async list(user, query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const scope = scopeService.policyScope(user, 'p');

    const proposalClause =
      user.role === 'AGENT'
        ? 'pr.agentId = ?'
        : user.role === 'CUSTOMER'
        ? 'EXISTS (SELECT 1 FROM proposers prp_s WHERE prp_s.id = pr.proposerId AND prp_s.userId = ?)'
        : ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'].includes(user.role)
        ? '1=1'
        : '1=0';

    const where = [
      `((r.policyId IS NULL AND EXISTS (SELECT 1 FROM proposals pr WHERE pr.id = r.proposalId AND ${proposalClause})) OR (r.policyId IS NOT NULL AND ${scope.clause}))`,
    ];
    const params = [];
    if (user.role === 'AGENT' || user.role === 'CUSTOMER') params.push(user.id);
    params.push(...scope.params);

    if (query.policyId) {
      where.push('r.policyId = ?');
      params.push(Number(query.policyId));
    }
    if (query.receiptType) {
      where.push('r.receiptType = ?');
      params.push(query.receiptType);
    }
    if (query.from) {
      where.push('r.receiptDate >= ?');
      params.push(query.from);
    }
    if (query.to) {
      where.push('r.receiptDate <= ?');
      params.push(query.to);
    }
    if (search) {
      where.push('(r.receiptNumber LIKE ? OR p.policyNumber LIKE ? OR prp.fullName LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM receipts r
       LEFT JOIN policies p ON p.id = r.policyId
       LEFT JOIN proposers prp ON prp.id = p.proposerId
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT r.id, r.receiptNumber, r.proposalId, r.policyId, r.receiptType, r.amount,
              r.paymentMethod, r.referenceNumber, r.receiptDate, r.reversesReceiptId, r.reason, r.createdAt,
              p.policyNumber, prp.fullName AS proposerName, u.fullName AS createdByName,
              rev.id AS reversedById, rev.receiptNumber AS reversedByNumber
       FROM receipts r
       LEFT JOIN policies p ON p.id = r.policyId
       LEFT JOIN proposers prp ON prp.id = p.proposerId
       LEFT JOIN users u ON u.id = r.createdBy
       LEFT JOIN receipts rev ON rev.reversesReceiptId = r.id
       WHERE ${whereSql}
       ORDER BY r.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map((r) => ({ ...r, amount: Number(r.amount) })),
      total: countRow.total,
      page,
      limit,
    };
  },

  async getById(user, receiptId) {
    const scope = scopeService.policyScope(user, 'p');
    const proposalClause =
      user.role === 'AGENT'
        ? 'pr.agentId = ?'
        : user.role === 'CUSTOMER'
        ? 'EXISTS (SELECT 1 FROM proposers prp_s WHERE prp_s.id = pr.proposerId AND prp_s.userId = ?)'
        : ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'].includes(user.role)
        ? '1=1'
        : '1=0';
    const extraParams = user.role === 'AGENT' || user.role === 'CUSTOMER' ? [user.id] : [];

    const [rows] = await pool.query(
      `SELECT r.*, p.policyNumber, COALESCE(prp.fullName, prp2.fullName) AS proposerName, u.fullName AS createdByName,
              rev.id AS reversedById, rev.receiptNumber AS reversedByNumber,
              orig.receiptNumber AS reversesReceiptNumber
       FROM receipts r
       LEFT JOIN policies p ON p.id = r.policyId
       LEFT JOIN proposers prp ON prp.id = p.proposerId
       LEFT JOIN proposals pr ON pr.id = r.proposalId
       LEFT JOIN proposers prp2 ON prp2.id = pr.proposerId
       LEFT JOIN users u ON u.id = r.createdBy
       LEFT JOIN receipts rev ON rev.reversesReceiptId = r.id
       LEFT JOIN receipts orig ON orig.id = r.reversesReceiptId
       WHERE r.id = ?
         AND ((r.policyId IS NOT NULL AND ${scope.clause}) OR (r.policyId IS NULL AND pr.id IS NOT NULL AND ${proposalClause}))
       LIMIT 1`,
      [receiptId, ...scope.params, ...extraParams]
    );

    if (!rows.length) {
      throw new AppError(404, 'RECEIPT_NOT_FOUND', 'Receipt not found.');
    }

    const [allocations] = await pool.query(
      `SELECT i.id, i.installmentNumber, i.dueDate, i.amount, i.status, i.paidDate
       FROM receiptAllocations ra
       JOIN installments i ON i.id = ra.installmentId
       WHERE ra.receiptId = ?
       ORDER BY i.installmentNumber ASC`,
      [receiptId]
    );

    return {
      ...rows[0],
      amount: Number(rows[0].amount),
      allocations: allocations.map((a) => ({ ...a, amount: Number(a.amount) })),
    };
  },

  async reverse(user, receiptId, { reason }) {
    return withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM receipts WHERE id = ? FOR UPDATE', [receiptId]);
      if (!rows.length) {
        throw new AppError(404, 'RECEIPT_NOT_FOUND', 'Receipt not found.');
      }
      const orig = rows[0];

      if (orig.receiptType === 'REVERSAL') {
        throw new AppError(422, 'CANNOT_REVERSE_REVERSAL', 'A reversal receipt cannot be reversed.');
      }

      const [existingRev] = await conn.query(
        'SELECT id FROM receipts WHERE reversesReceiptId = ? LIMIT 1',
        [receiptId]
      );
      if (existingRev.length) {
        throw new AppError(409, 'ALREADY_REVERSED', 'This receipt has already been reversed.');
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const revAmount = -Math.abs(Number(orig.amount));

      const [revRes] = await conn.query(
        `INSERT INTO receipts (receiptNumber, proposalId, policyId, receiptType, amount, paymentMethod, referenceNumber, receiptDate, reversesReceiptId, reason, createdBy)
         VALUES ('TEMP', ?, ?, 'REVERSAL', ?, ?, ?, ?, ?, ?, ?)`,
        [
          orig.proposalId,
          orig.policyId,
          revAmount,
          orig.paymentMethod,
          orig.referenceNumber,
          businessDate,
          orig.id,
          reason.trim(),
          user.id,
        ]
      );
      const reversalId = revRes.insertId;
      const reversalNumber = formatCode('RC', reversalId);
      await conn.query('UPDATE receipts SET receiptNumber = ? WHERE id = ?', [reversalNumber, reversalId]);

      const [allocRows] = await conn.query(
        'SELECT installmentId FROM receiptAllocations WHERE receiptId = ?',
        [orig.id]
      );
      const reopenedIds = allocRows.map((a) => a.installmentId);

      if (reopenedIds.length) {
        await conn.query(
          `UPDATE installments
           SET status = 'DUE', paidDate = NULL, receiptId = NULL
           WHERE id IN (?)`,
          [reopenedIds]
        );
      }

      await auditService.log(conn, user.id, 'RECEIPT_REVERSED', 'receipt', reversalId, {
        reversalNumber,
        reversesReceiptId: orig.id,
        reason: reason.trim(),
        reopenedInstallmentIds: reopenedIds,
        businessDate,
      });

      return {
        id: reversalId,
        receiptNumber: reversalNumber,
        reversesReceiptId: orig.id,
        amount: revAmount,
        receiptDate: businessDate,
        reopenedInstallmentIds: reopenedIds,
      };
    });
  },
};
