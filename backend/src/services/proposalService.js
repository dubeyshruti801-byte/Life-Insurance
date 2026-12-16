import { pool, withTransaction } from '../config/db.js';
import { ageOn, d } from '../calculations/money.js';
import { calculateQuote } from '../calculations/quoteCalculation.js';
import { checkNominees } from '../calculations/nomineeRules.js';
import { buildSchedule, maturityDate } from '../calculations/scheduleCalculation.js';
import { AppError, formatCode, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';
import { settingsService } from './settingsService.js';
import { scopeService } from './scopeService.js';
import { planService } from './planService.js';

function parseJsonSafe(raw) {
  if (typeof raw !== 'string') return raw ?? null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const proposalService = {
  async create(user, payload) {
    const { proposer, planId, sumAssured, termYears, paymentMode, nominees } = payload;

    return withTransaction(async (conn) => {
      const businessDate = await settingsService.getBusinessDate(conn);
      const proposerAge = ageOn(proposer.dateOfBirth, businessDate);
      if (proposerAge < 18) {
        throw new AppError(400, 'PROPOSER_UNDERAGE', 'Proposer must be at least 18 years old.', {
          'proposer.dateOfBirth': 'Proposer must be 18 or older.',
        });
      }

      const nomErrors = checkNominees(nominees, businessDate);
      if (nomErrors.length) {
        throw new AppError(400, 'INVALID_NOMINEES', nomErrors.join('; '), {
          nominees: nomErrors.join('; '),
        });
      }

      const plan = await planService.getById(planId, conn);
      if (!plan.isActive) {
        throw new AppError(422, 'PLAN_INACTIVE', 'Selected plan is inactive.');
      }

      const quoteSettings = await settingsService.getQuoteSettings(conn);
      const quote = calculateQuote(
        {
          dateOfBirth: proposer.dateOfBirth,
          sumAssured,
          termYears,
          paymentMode,
          tobaccoUse: Boolean(proposer.tobaccoUse),
          onDate: businessDate,
        },
        plan,
        quoteSettings
      );
      if (!quote.ok) {
        throw new AppError(422, 'QUOTE_REFUSED', quote.errors.join('; '));
      }

      const panUpper = proposer.pan.trim().toUpperCase();
      const mobileTrim = proposer.mobile.trim();
      const [existingProposers] = await conn.query(
        'SELECT id, mobile, pan, agentId FROM proposers WHERE mobile = ? OR pan = ?',
        [mobileTrim, panUpper]
      );

      let proposerId;
      if (existingProposers.length) {
        const match = existingProposers[0];
        if (existingProposers.length > 1 || match.mobile !== mobileTrim || match.pan !== panUpper) {
          throw new AppError(409, 'DUPLICATE_PROPOSER', 'Mobile or PAN already belongs to another proposer.', {
            'proposer.mobile': match.mobile === mobileTrim ? 'Mobile already registered.' : undefined,
            'proposer.pan': match.pan === panUpper ? 'PAN already registered.' : undefined,
          });
        }
        proposerId = match.id;
      } else {
        const [matchingUser] = await conn.query(
          `SELECT id FROM users WHERE role = 'CUSTOMER' AND mobile = ? LIMIT 1`,
          [mobileTrim]
        );
        const agentIdForProposer = user.role === 'AGENT' ? user.id : payload.agentId || null;
        const [pRes] = await conn.query(
          `INSERT INTO proposers (userId, agentId, fullName, dateOfBirth, gender, mobile, email, pan, address, occupation, tobaccoUse)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            matchingUser.length ? matchingUser[0].id : null,
            agentIdForProposer,
            proposer.fullName.trim(),
            proposer.dateOfBirth,
            proposer.gender,
            mobileTrim,
            proposer.email?.trim() || null,
            panUpper,
            proposer.address.trim(),
            proposer.occupation.trim(),
            Boolean(proposer.tobaccoUse),
          ]
        );
        proposerId = pRes.insertId;
      }

      const agentId = user.role === 'AGENT' ? user.id : payload.agentId || null;
      const [propRes] = await conn.query(
        `INSERT INTO proposals
           (proposalNumber, proposerId, planId, agentId, sumAssured, termYears, paymentMode,
            annualPremium, installmentPremium, premiumBreakdown, status, createdBy)
         VALUES ('TEMP', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
        [
          proposerId,
          planId,
          agentId,
          sumAssured,
          termYears,
          paymentMode,
          quote.annualPremium,
          quote.installmentPremium,
          JSON.stringify(quote),
          user.id,
        ]
      );
      const proposalId = propRes.insertId;
      const proposalNumber = formatCode('PR', proposalId);
      await conn.query('UPDATE proposals SET proposalNumber = ? WHERE id = ?', [proposalNumber, proposalId]);

      for (const n of nominees) {
        await conn.query(
          `INSERT INTO nominees (proposalId, fullName, relation, dateOfBirth, sharePercent, appointeeName, appointeeRelation)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            proposalId,
            n.fullName.trim(),
            n.relation.trim(),
            n.dateOfBirth,
            n.sharePercent,
            n.appointeeName?.trim() || null,
            n.appointeeRelation?.trim() || null,
          ]
        );
      }

      await auditService.log(conn, user.id, 'PROPOSAL_CREATED', 'proposal', proposalId, {
        proposalNumber,
        proposerId,
        planId,
        sumAssured,
      });

      return this.getByIdInConn(conn, user, proposalId);
    });
  },

  async list(user, query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const scope = scopeService.proposalScope(user, 'pr');
    const where = [scope.clause];
    const params = [...scope.params];

    if (query.status && ['PENDING', 'APPROVED', 'DECLINED', 'ISSUED'].includes(query.status)) {
      where.push('pr.status = ?');
      params.push(query.status);
    }
    if (search) {
      where.push('(pr.proposalNumber LIKE ? OR prp.fullName LIKE ? OR pl.name LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM proposals pr
       JOIN proposers prp ON prp.id = pr.proposerId
       JOIN plans pl ON pl.id = pr.planId
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT pr.*, prp.fullName AS proposerName, prp.mobile AS proposerMobile,
              pl.name AS planName, pl.planType, ag.fullName AS agentName,
              r.id AS firstReceiptId, r.receiptNumber AS firstReceiptNumber
       FROM proposals pr
       JOIN proposers prp ON prp.id = pr.proposerId
       JOIN plans pl ON pl.id = pr.planId
       LEFT JOIN users ag ON ag.id = pr.agentId
       LEFT JOIN receipts r
         ON r.proposalId = pr.id
        AND r.receiptType = 'FIRST_PREMIUM'
        AND NOT EXISTS (SELECT 1 FROM receipts rev WHERE rev.reversesReceiptId = r.id)
       WHERE ${whereSql}
       ORDER BY pr.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map((r) => ({
        ...r,
        sumAssured: Number(r.sumAssured),
        annualPremium: Number(r.annualPremium),
        installmentPremium: Number(r.installmentPremium),
        premiumBreakdown: parseJsonSafe(r.premiumBreakdown),
      })),
      total: countRow.total,
      page,
      limit,
    };
  },

  async getByIdInConn(conn, user, proposalId) {
    const db = conn || pool;
    const scope = scopeService.proposalScope(user, 'pr');
    const [rows] = await db.query(
      `SELECT pr.*, prp.fullName AS proposerName, prp.dateOfBirth AS proposerDob, prp.gender AS proposerGender,
              prp.mobile AS proposerMobile, prp.email AS proposerEmail, prp.pan AS proposerPan,
              prp.address AS proposerAddress, prp.occupation AS proposerOccupation, prp.tobaccoUse AS proposerTobacco,
              pl.name AS planName, pl.planType, pl.code AS planCode,
              ag.fullName AS agentName,
              pol.id AS policyId, pol.policyNumber
       FROM proposals pr
       JOIN proposers prp ON prp.id = pr.proposerId
       JOIN plans pl ON pl.id = pr.planId
       LEFT JOIN users ag ON ag.id = pr.agentId
       LEFT JOIN policies pol ON pol.proposalId = pr.id
       WHERE pr.id = ? AND ${scope.clause}
       LIMIT 1`,
      [proposalId, ...scope.params]
    );
    if (!rows.length) {
      throw new AppError(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.');
    }

    const row = rows[0];
    const [nominees] = await db.query('SELECT * FROM nominees WHERE proposalId = ? ORDER BY id ASC', [proposalId]);
    const [receipts] = await db.query(
      `SELECT id, receiptNumber, receiptType, amount, paymentMethod, referenceNumber, receiptDate
       FROM receipts
       WHERE proposalId = ?
         AND receiptType = 'FIRST_PREMIUM'
         AND NOT EXISTS (SELECT 1 FROM receipts rev WHERE rev.reversesReceiptId = receipts.id)
       ORDER BY id ASC`,
      [proposalId]
    );

    return {
      ...row,
      sumAssured: Number(row.sumAssured),
      annualPremium: Number(row.annualPremium),
      installmentPremium: Number(row.installmentPremium),
      premiumBreakdown: parseJsonSafe(row.premiumBreakdown),
      nominees: nominees.map((n) => ({ ...n, sharePercent: Number(n.sharePercent), isDeceased: Boolean(n.isDeceased) })),
      firstReceipt: receipts[0] ? { ...receipts[0], amount: Number(receipts[0].amount) } : null,
    };
  },

  async getById(user, proposalId) {
    return this.getByIdInConn(null, user, proposalId);
  },

  async decide(user, proposalId, { decision, declineReason }) {
    if (decision === 'DECLINED' && (!declineReason || declineReason.trim().length < 3)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Decline reason is required.', {
        declineReason: 'Please enter a reason for declining.',
      });
    }

    return withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM proposals WHERE id = ? FOR UPDATE', [proposalId]);
      if (!rows.length) {
        throw new AppError(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.');
      }
      if (rows[0].status !== 'PENDING') {
        throw new AppError(422, 'INVALID_STATE', `Proposal is already ${rows[0].status}.`);
      }

      await conn.query(
        `UPDATE proposals SET status = ?, declineReason = ?, decidedBy = ?, decidedAt = NOW() WHERE id = ?`,
        [decision, decision === 'DECLINED' ? declineReason.trim() : null, user.id, proposalId]
      );

      await auditService.log(conn, user.id, `PROPOSAL_${decision}`, 'proposal', proposalId, {
        declineReason: declineReason?.trim() || null,
      });

      return this.getByIdInConn(conn, user, proposalId);
    });
  },

  async firstReceipt(user, proposalId, { amount, paymentMethod, referenceNumber }) {
    if (paymentMethod !== 'CASH' && (!referenceNumber || !referenceNumber.trim())) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Reference number is required for non-cash payments.', {
        referenceNumber: 'Reference number is required unless payment method is CASH.',
      });
    }

    return withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM proposals WHERE id = ? FOR UPDATE', [proposalId]);
      if (!rows.length) {
        throw new AppError(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.');
      }
      const prop = rows[0];
      if (prop.status !== 'APPROVED') {
        throw new AppError(422, 'PROPOSAL_NOT_APPROVED', 'Proposal must be APPROVED before recording first receipt.');
      }

      const [existing] = await conn.query(
        `SELECT id FROM receipts
         WHERE proposalId = ?
           AND receiptType = 'FIRST_PREMIUM'
           AND NOT EXISTS (SELECT 1 FROM receipts rev WHERE rev.reversesReceiptId = receipts.id)
         LIMIT 1`,
        [proposalId]
      );
      if (existing.length) {
        throw new AppError(409, 'FIRST_RECEIPT_EXISTS', 'First premium receipt has already been recorded.');
      }

      const instAmt = d(prop.installmentPremium);
      const paidAmt = d(amount);
      if (paidAmt.lt(instAmt) || !paidAmt.mod(instAmt).eq(0)) {
        throw new AppError(
          422,
          'INVALID_PAYMENT_AMOUNT',
          `First receipt must equal one or more whole instalments of ${prop.installmentPremium}.`
        );
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const [recRes] = await conn.query(
        `INSERT INTO receipts (receiptNumber, proposalId, receiptType, amount, paymentMethod, referenceNumber, receiptDate, createdBy)
         VALUES ('TEMP', ?, 'FIRST_PREMIUM', ?, ?, ?, ?, ?)`,
        [proposalId, Number(amount), paymentMethod, referenceNumber?.trim() || null, businessDate, user.id]
      );
      const receiptId = recRes.insertId;
      const receiptNumber = formatCode('RC', receiptId);
      await conn.query('UPDATE receipts SET receiptNumber = ? WHERE id = ?', [receiptNumber, receiptId]);

      await auditService.log(conn, user.id, 'FIRST_RECEIPT_RECORDED', 'receipt', receiptId, {
        proposalId,
        receiptNumber,
        amount: Number(amount),
      });

      return {
        id: receiptId,
        receiptNumber,
        proposalId,
        receiptType: 'FIRST_PREMIUM',
        amount: Number(amount),
        paymentMethod,
        referenceNumber: referenceNumber?.trim() || null,
        receiptDate: businessDate,
      };
    });
  },

  async issue(user, proposalId) {
    return withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM proposals WHERE id = ? FOR UPDATE', [proposalId]);
      if (!rows.length) {
        throw new AppError(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.');
      }
      const prop = rows[0];

      // Idempotent check (Section 4.5)
      const [existingPolicies] = await conn.query('SELECT * FROM policies WHERE proposalId = ? LIMIT 1', [proposalId]);
      if (existingPolicies.length) {
        return {
          ...existingPolicies[0],
          sumAssured: Number(existingPolicies[0].sumAssured),
          annualPremium: Number(existingPolicies[0].annualPremium),
          installmentPremium: Number(existingPolicies[0].installmentPremium),
          idempotent: true,
        };
      }

      if (prop.status !== 'APPROVED') {
        throw new AppError(422, 'PROPOSAL_NOT_APPROVED', 'Proposal must be APPROVED before issuing.');
      }

      const [receipts] = await conn.query(
        `SELECT * FROM receipts
         WHERE proposalId = ?
           AND receiptType = 'FIRST_PREMIUM'
           AND NOT EXISTS (SELECT 1 FROM receipts rev WHERE rev.reversesReceiptId = receipts.id)
         LIMIT 1 FOR UPDATE`,
        [proposalId]
      );
      if (!receipts.length) {
        throw new AppError(422, 'FIRST_RECEIPT_MISSING', 'First premium receipt must be recorded before issuing.');
      }
      const firstReceipt = receipts[0];

      const commencementDate = await settingsService.getBusinessDate(conn);
      const matDate = maturityDate(commencementDate, prop.termYears);

      const [polRes] = await conn.query(
        `INSERT INTO policies
           (policyNumber, proposalId, proposerId, planId, agentId, sumAssured, termYears, paymentMode,
            annualPremium, installmentPremium, commencementDate, maturityDate, status)
         VALUES ('TEMP', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'IN_FORCE')`,
        [
          proposalId,
          prop.proposerId,
          prop.planId,
          prop.agentId,
          prop.sumAssured,
          prop.termYears,
          prop.paymentMode,
          prop.annualPremium,
          prop.installmentPremium,
          commencementDate,
          matDate,
        ]
      );
      const policyId = polRes.insertId;
      const policyNumber = formatCode('LI', policyId);
      await conn.query('UPDATE policies SET policyNumber = ? WHERE id = ?', [policyNumber, policyId]);
      await conn.query('UPDATE receipts SET policyId = ? WHERE id = ?', [policyId, firstReceipt.id]);

      const schedule = buildSchedule({
        commencementDate,
        termYears: prop.termYears,
        paymentMode: prop.paymentMode,
        installmentPremium: Number(prop.installmentPremium),
      });

      const paidCount = Math.max(
        1,
        Math.round(Number(firstReceipt.amount) / Number(prop.installmentPremium))
      );

      for (const item of schedule) {
        const isPaid = item.installmentNumber <= paidCount;
        const [instRes] = await conn.query(
          `INSERT INTO installments (policyId, installmentNumber, dueDate, amount, status, paidDate, receiptId)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            policyId,
            item.installmentNumber,
            item.dueDate,
            item.amount,
            isPaid ? 'PAID' : 'DUE',
            isPaid ? firstReceipt.receiptDate : null,
            isPaid ? firstReceipt.id : null,
          ]
        );
        if (isPaid) {
          await conn.query('INSERT INTO receiptAllocations (receiptId, installmentId) VALUES (?, ?)', [
            firstReceipt.id,
            instRes.insertId,
          ]);
        }
      }

      await conn.query(
        `INSERT INTO policyStatusHistory (policyId, fromStatus, toStatus, reason, changedBy, businessDate)
         VALUES (?, 'NEW', 'IN_FORCE', 'Policy issued', ?, ?)`,
        [policyId, user.id, commencementDate]
      );

      await conn.query(`UPDATE proposals SET status = 'ISSUED' WHERE id = ?`, [proposalId]);

      await auditService.log(conn, user.id, 'POLICY_ISSUED', 'policy', policyId, {
        policyNumber,
        proposalId,
        commencementDate,
        maturityDate: matDate,
      });

      const [issued] = await conn.query('SELECT * FROM policies WHERE id = ? LIMIT 1', [policyId]);
      return {
        ...issued[0],
        sumAssured: Number(issued[0].sumAssured),
        annualPremium: Number(issued[0].annualPremium),
        installmentPremium: Number(issued[0].installmentPremium),
      };
    });
  },
};
