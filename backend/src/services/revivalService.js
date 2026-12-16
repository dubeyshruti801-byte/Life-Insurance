import { pool, withTransaction } from '../config/db.js';
import { calculateRevival } from '../calculations/revivalCalculation.js';
import { AppError, formatCode, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';
import { settingsService } from './settingsService.js';
import { scopeService } from './scopeService.js';
import { statusService } from './statusService.js';

export const revivalService = {
  async getQuote(user, policyId) {
    const scope = scopeService.policyScope(user, 'p');
    const [policies] = await pool.query(
      `SELECT p.id, p.policyNumber, p.status FROM policies p WHERE p.id = ? AND ${scope.clause} LIMIT 1`,
      [policyId, ...scope.params]
    );
    if (!policies.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }
    const policy = policies[0];
    if (policy.status !== 'LAPSED') {
      throw new AppError(422, 'NOT_LAPSED', `Only LAPSED policies can be revived (current status: ${policy.status}).`);
    }

    const [unpaid] = await pool.query(
      `SELECT id, installmentNumber, dueDate, amount
       FROM installments
       WHERE policyId = ? AND status = 'DUE'
       ORDER BY installmentNumber ASC`,
      [policyId]
    );

    const businessDate = await settingsService.getBusinessDate();
    const quote = calculateRevival(
      unpaid.map((u) => ({ dueDate: u.dueDate, amount: Number(u.amount) })),
      businessDate
    );

    if (!quote.ok) {
      throw new AppError(422, 'REVIVAL_NOT_ELIGIBLE', quote.error);
    }

    return {
      policyId: policy.id,
      policyNumber: policy.policyNumber,
      businessDate,
      ...quote,
    };
  },

  async create(user, { policyId, healthDeclaration, healthDeclarationAccepted }) {
    return withTransaction(async (conn) => {
      const scope = scopeService.policyScope(user, 'p');
      const [policies] = await conn.query(
        `SELECT p.id, p.policyNumber, p.status FROM policies p WHERE p.id = ? AND ${scope.clause} FOR UPDATE`,
        [policyId, ...scope.params]
      );
      if (!policies.length) {
        throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
      }
      if (policies[0].status !== 'LAPSED') {
        throw new AppError(422, 'NOT_LAPSED', 'Only LAPSED policies can be revived.');
      }

      const [existing] = await conn.query(
        `SELECT id FROM revivalRequests WHERE policyId = ? AND status IN ('PENDING', 'APPROVED') LIMIT 1`,
        [policyId]
      );
      if (existing.length) {
        throw new AppError(409, 'REVIVAL_EXISTS', 'An active revival request already exists for this policy.');
      }

      const [unpaid] = await conn.query(
        `SELECT id, dueDate, amount FROM installments WHERE policyId = ? AND status = 'DUE' ORDER BY installmentNumber ASC`,
        [policyId]
      );
      const businessDate = await settingsService.getBusinessDate(conn);
      const quote = calculateRevival(
        unpaid.map((u) => ({ dueDate: u.dueDate, amount: Number(u.amount) })),
        businessDate
      );
      if (!quote.ok) {
        throw new AppError(422, 'REVIVAL_NOT_ELIGIBLE', quote.error);
      }

      if (quote.healthDeclarationRequired) {
        if (!healthDeclaration?.trim() || !healthDeclarationAccepted) {
          throw new AppError(
            400,
            'HEALTH_DECLARATION_REQUIRED',
            'A signed health declaration is required when more than 180 days have elapsed.',
            { healthDeclaration: 'Please enter and confirm the health declaration.' }
          );
        }
      }

      const [res] = await conn.query(
        `INSERT INTO revivalRequests
           (policyId, requestDate, arrearsAmount, interestAmount, totalAmount, daysElapsed, healthDeclarationRequired, healthDeclaration, status, requestedBy)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
        [
          policyId,
          businessDate,
          quote.arrearsAmount,
          quote.interestAmount,
          quote.totalAmount,
          quote.daysElapsed,
          quote.healthDeclarationRequired,
          healthDeclaration?.trim() || null,
          user.id,
        ]
      );

      await auditService.log(conn, user.id, 'REVIVAL_REQUESTED', 'revivalRequest', res.insertId, {
        policyId,
        ...quote,
      });

      return {
        id: res.insertId,
        policyId,
        policyNumber: policies[0].policyNumber,
        requestDate: businessDate,
        status: 'PENDING',
        ...quote,
      };
    });
  },

  async list(user, query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const scope = scopeService.policyScope(user, 'p');

    const where = [scope.clause];
    const params = [...scope.params];

    if (query.status && ['PENDING', 'APPROVED', 'DECLINED', 'COMPLETED'].includes(query.status)) {
      where.push('rr.status = ?');
      params.push(query.status);
    }
    if (query.policyId) {
      where.push('rr.policyId = ?');
      params.push(Number(query.policyId));
    }
    if (search) {
      where.push('(p.policyNumber LIKE ? OR prp.fullName LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like);
    }

    const whereSql = where.join(' AND ');
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM revivalRequests rr
       JOIN policies p ON p.id = rr.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT rr.*, p.policyNumber, prp.fullName AS proposerName, pl.name AS planName
       FROM revivalRequests rr
       JOIN policies p ON p.id = rr.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       JOIN plans pl ON pl.id = p.planId
       WHERE ${whereSql}
       ORDER BY rr.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map((r) => ({
        ...r,
        arrearsAmount: Number(r.arrearsAmount),
        interestAmount: Number(r.interestAmount),
        totalAmount: Number(r.totalAmount),
      })),
      total: countRow.total,
      page,
      limit,
    };
  },

  async decide(user, revivalId, { decision, reason }) {
    if (decision === 'DECLINED' && (!reason || reason.trim().length < 3)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'A reason is required when declining a revival.', {
        reason: 'Please provide a reason for declining.',
      });
    }

    return withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM revivalRequests WHERE id = ? FOR UPDATE', [revivalId]);
      if (!rows.length) {
        throw new AppError(404, 'REVIVAL_NOT_FOUND', 'Revival request not found.');
      }
      const rr = rows[0];
      if (rr.status !== 'PENDING') {
        throw new AppError(422, 'INVALID_STATE', `Revival request is already ${rr.status}.`);
      }

      await conn.query(
        'UPDATE revivalRequests SET status = ?, reason = ?, decidedBy = ? WHERE id = ?',
        [decision, reason?.trim() || null, user.id, revivalId]
      );

      await auditService.log(conn, user.id, `REVIVAL_${decision}`, 'revivalRequest', revivalId, {
        policyId: rr.policyId,
        reason: reason?.trim() || null,
      });

      return { id: revivalId, policyId: rr.policyId, status: decision, reason: reason?.trim() || null };
    });
  },

  async recordPayment(user, revivalId, { amount, paymentMethod, referenceNumber }) {
    if (paymentMethod !== 'CASH' && (!referenceNumber || !referenceNumber.trim())) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Reference number is required for non-cash payments.', {
        referenceNumber: 'Reference number is required unless payment method is CASH.',
      });
    }

    return withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM revivalRequests WHERE id = ? FOR UPDATE', [revivalId]);
      if (!rows.length) {
        throw new AppError(404, 'REVIVAL_NOT_FOUND', 'Revival request not found.');
      }
      const rr = rows[0];
      if (rr.status !== 'APPROVED') {
        throw new AppError(422, 'REVIVAL_NOT_APPROVED', 'Revival must be APPROVED before payment.');
      }

      const [policies] = await conn.query('SELECT id, policyNumber, status FROM policies WHERE id = ? FOR UPDATE', [
        rr.policyId,
      ]);
      if (!policies.length || policies[0].status !== 'LAPSED') {
        throw new AppError(422, 'NOT_LAPSED', 'Policy is not in LAPSED state.');
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const [unpaid] = await conn.query(
        `SELECT id, installmentNumber, dueDate, amount
         FROM installments
         WHERE policyId = ? AND status = 'DUE'
         ORDER BY installmentNumber ASC
         FOR UPDATE`,
        [rr.policyId]
      );

      const quote = calculateRevival(
        unpaid.map((u) => ({ dueDate: u.dueDate, amount: Number(u.amount) })),
        businessDate
      );
      if (!quote.ok) {
        throw new AppError(422, 'REVIVAL_NOT_ELIGIBLE', quote.error);
      }

      if (Math.abs(Number(amount) - Number(quote.totalAmount)) > 0.009) {
        throw new AppError(
          422,
          'AMOUNT_MISMATCH',
          `Revival amount recalculated for ${businessDate} is ${quote.totalAmount}. Received ${amount}.`
        );
      }

      const [recRes] = await conn.query(
        `INSERT INTO receipts (receiptNumber, policyId, receiptType, amount, paymentMethod, referenceNumber, receiptDate, createdBy)
         VALUES ('TEMP', ?, 'REVIVAL', ?, ?, ?, ?, ?)`,
        [rr.policyId, quote.totalAmount, paymentMethod, referenceNumber?.trim() || null, businessDate, user.id]
      );
      const receiptId = recRes.insertId;
      const receiptNumber = formatCode('RC', receiptId);
      await conn.query('UPDATE receipts SET receiptNumber = ? WHERE id = ?', [receiptNumber, receiptId]);

      const dueToPay = unpaid.filter((i) => i.dueDate <= businessDate);
      for (const inst of dueToPay) {
        await conn.query('INSERT INTO receiptAllocations (receiptId, installmentId) VALUES (?, ?)', [
          receiptId,
          inst.id,
        ]);
        await conn.query('UPDATE installments SET status = ?, paidDate = ?, receiptId = ? WHERE id = ?', [
          'PAID',
          businessDate,
          receiptId,
          inst.id,
        ]);
      }

      await statusService.changeStatus(
        conn,
        rr.policyId,
        'IN_FORCE',
        `Revival completed via receipt ${receiptNumber}`,
        user.id
      );
      await conn.query('UPDATE policies SET lastRevivalDate = ? WHERE id = ?', [businessDate, rr.policyId]);

      await conn.query(
        `UPDATE revivalRequests
         SET status = 'COMPLETED', receiptId = ?, arrearsAmount = ?, interestAmount = ?, totalAmount = ?, daysElapsed = ?
         WHERE id = ?`,
        [receiptId, quote.arrearsAmount, quote.interestAmount, quote.totalAmount, quote.daysElapsed, revivalId]
      );

      await auditService.log(conn, user.id, 'REVIVAL_COMPLETED', 'revivalRequest', revivalId, {
        receiptId,
        receiptNumber,
        policyId: rr.policyId,
        ...quote,
      });

      return {
        id: revivalId,
        status: 'COMPLETED',
        receiptId,
        receiptNumber,
        policyId: rr.policyId,
        ...quote,
      };
    });
  },
};
