import { pool, withTransaction } from '../config/db.js';
import { money } from '../calculations/money.js';
import { accrue, maxLoan, repay } from '../calculations/loanCalculation.js';
import { AppError, formatCode, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';
import { scopeService } from './scopeService.js';
import { settingsService } from './settingsService.js';
import { computePolicySurrenderSnapshot } from './surrenderService.js';

const LOAN_INTEREST_RATE = 10;

async function computeLoanEligibility(conn, policy, businessDate, excludeLoanId = null) {
  const snap = await computePolicySurrenderSnapshot(conn, policy, businessDate);

  const openParams = [policy.id];
  let openSql = `SELECT id, status FROM loans WHERE policyId = ? AND status IN ('REQUESTED', 'APPROVED')`;
  if (excludeLoanId != null) {
    openSql += ' AND id <> ?';
    openParams.push(excludeLoanId);
  }
  openSql += ' ORDER BY id DESC LIMIT 1';
  const [openLoans] = await conn.query(openSql, openParams);
  const openLoan = openLoans[0] || null;

  const [pendingSurrender] = await conn.query(
    `SELECT id FROM surrenderRequests WHERE policyId = ? AND status = 'PENDING' LIMIT 1`,
    [policy.id]
  );

  const svVal = snap.sv.ok ? snap.sv.surrenderValue : 0;
  const maxLoanVal = policy.status === 'IN_FORCE' && snap.sv.ok ? maxLoan(svVal) : 0;

  if (policy.planType === 'TERM') {
    return {
      eligible: false,
      reason: 'Term plans have no loan value.',
      surrenderValue: 0,
      maxLoan: 0,
      openLoanId: null,
      snap,
    };
  }
  if (policy.status !== 'IN_FORCE') {
    return {
      eligible: false,
      reason: `Policy loans are allowed only for IN_FORCE policies (current status: ${policy.status}).`,
      surrenderValue: svVal,
      maxLoan: 0,
      openLoanId: openLoan ? openLoan.id : null,
      snap,
    };
  }
  if (snap.yearsPaid < 3 || !snap.sv.ok) {
    return {
      eligible: false,
      reason: 'Policy loan requires at least 3 full years of premiums paid.',
      surrenderValue: 0,
      maxLoan: 0,
      openLoanId: openLoan ? openLoan.id : null,
      snap,
    };
  }
  if (pendingSurrender.length) {
    return {
      eligible: false,
      reason: 'Cannot request a loan while a surrender request is pending.',
      surrenderValue: svVal,
      maxLoan: maxLoanVal,
      openLoanId: openLoan ? openLoan.id : null,
      snap,
    };
  }
  if (openLoan) {
    return {
      eligible: false,
      reason: 'An open loan request or active loan already exists for this policy.',
      surrenderValue: svVal,
      maxLoan: maxLoanVal,
      openLoanId: openLoan.id,
      snap,
    };
  }

  return {
    eligible: true,
    reason: '',
    surrenderValue: svVal,
    maxLoan: maxLoanVal,
    openLoanId: null,
    snap,
  };
}

function withLiveBalance(loanRow, businessDate) {
  if (!loanRow) return null;
  const base = {
    ...loanRow,
    principalRequested: Number(loanRow.principalRequested),
    principalApproved: loanRow.principalApproved != null ? Number(loanRow.principalApproved) : null,
    principalOutstanding: Number(loanRow.principalOutstanding || 0),
    interestOutstanding: Number(loanRow.interestOutstanding || 0),
    interestAccruedUpto: loanRow.interestAccruedUpto || loanRow.disbursedDate || businessDate,
  };
  if (base.status === 'APPROVED') {
    const accrued = accrue(base, businessDate);
    return {
      ...base,
      interestOutstanding: accrued.interestOutstanding,
      interestAccruedUpto: accrued.interestAccruedUpto,
      totalOutstanding: accrued.totalOutstanding,
      interestRate: LOAN_INTEREST_RATE,
    };
  }
  return {
    ...base,
    totalOutstanding: 0,
    interestRate: LOAN_INTEREST_RATE,
  };
}

async function fetchLoanDetail(conn, loanId, user, businessDate, includeTransactions = true) {
  const scope = user ? scopeService.policyScope(user, 'p') : { clause: '1=1', params: [] };
  const [rows] = await conn.query(
    `SELECT l.*, p.policyNumber, p.status AS policyStatus, pl.name AS planName, prp.fullName AS proposerName
     FROM loans l
     JOIN policies p ON p.id = l.policyId
     JOIN plans pl ON pl.id = p.planId
     JOIN proposers prp ON prp.id = p.proposerId
     WHERE l.id = ? AND ${scope.clause}
     LIMIT 1`,
    [loanId, ...scope.params]
  );

  if (!rows.length) {
    return null;
  }

  const enriched = withLiveBalance(rows[0], businessDate);
  if (!includeTransactions) {
    return enriched;
  }

  const [txns] = await conn.query(
    `SELECT * FROM loanTransactions WHERE loanId = ? ORDER BY txnDate DESC, id DESC`,
    [loanId]
  );

  return {
    ...enriched,
    transactions: txns.map((t) => ({
      ...t,
      amount: Number(t.amount),
      principalPart: Number(t.principalPart),
      interestPart: Number(t.interestPart),
    })),
  };
}

export const loanService = {
  async checkEligibility(policyId, user) {
    const scope = scopeService.policyScope(user, 'p');
    const [rows] = await pool.query(
      `SELECT p.*, pl.planType, pl.bonusRatePer1000
       FROM policies p
       JOIN plans pl ON pl.id = p.planId
       WHERE p.id = ? AND ${scope.clause}
       LIMIT 1`,
      [policyId, ...scope.params]
    );

    if (!rows.length) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
    }

    const businessDate = await settingsService.getBusinessDate(pool);
    const { snap: _snap, ...result } = await computeLoanEligibility(pool, rows[0], businessDate);
    return result;
  },

  async createLoan({ policyId, amount }, user) {
    return withTransaction(async (conn) => {
      const scope = scopeService.policyScope(user, 'p');
      const [rows] = await conn.query(
        `SELECT p.*, pl.planType, pl.bonusRatePer1000
         FROM policies p
         JOIN plans pl ON pl.id = p.planId
         WHERE p.id = ? AND ${scope.clause}
         FOR UPDATE`,
        [policyId, ...scope.params]
      );

      if (!rows.length) {
        throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const elig = await computeLoanEligibility(conn, rows[0], businessDate);

      if (!elig.eligible) {
        throw new AppError(422, 'LOAN_NOT_ELIGIBLE', elig.reason);
      }

      const requested = money(amount);
      if (!(requested > 0) || requested > elig.maxLoan) {
        throw new AppError(
          422,
          'EXCEEDS_MAX_LOAN',
          `Requested amount must be between ₹1 and maximum eligible loan ₹${elig.maxLoan.toFixed(2)}.`
        );
      }

      const [ins] = await conn.query(
        `INSERT INTO loans (policyId, principalRequested, status, requestedBy)
         VALUES (?, ?, 'REQUESTED', ?)`,
        [policyId, requested, user.id]
      );

      await auditService.log(conn, user.id, 'LOAN_REQUESTED', 'loan', ins.insertId, {
        policyId,
        principalRequested: requested,
        maxLoan: elig.maxLoan,
      });

      return fetchLoanDetail(conn, ins.insertId, user, businessDate, true);
    });
  },

  async listLoans(query, user) {
    const { page, limit, offset, search } = parsePagination(query);
    const scope = scopeService.policyScope(user, 'p');

    const conditions = [scope.clause];
    const params = [...scope.params];

    if (query.policyId) {
      conditions.push('l.policyId = ?');
      params.push(Number(query.policyId));
    }
    if (query.status) {
      conditions.push('l.status = ?');
      params.push(query.status);
    }
    if (search) {
      conditions.push('(p.policyNumber LIKE ? OR prp.fullName LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.join(' AND ');
    const businessDate = await settingsService.getBusinessDate(pool);

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM loans l
       JOIN policies p ON p.id = l.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       WHERE ${where}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT l.*, p.policyNumber, p.status AS policyStatus, pl.name AS planName, prp.fullName AS proposerName
       FROM loans l
       JOIN policies p ON p.id = l.policyId
       JOIN plans pl ON pl.id = p.planId
       JOIN proposers prp ON prp.id = p.proposerId
       WHERE ${where}
       ORDER BY l.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map((row) => withLiveBalance(row, businessDate)),
      total: Number(countRows[0]?.total || 0),
      page,
      limit,
    };
  },

  async getLoanById(id, user) {
    const businessDate = await settingsService.getBusinessDate(pool);
    const detail = await fetchLoanDetail(pool, id, user, businessDate, true);
    if (!detail) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan not found.');
    }
    return detail;
  },

  async decideLoan(id, { decision, approvedAmount, reason }, user) {
    return withTransaction(async (conn) => {
      const [loanRows] = await conn.query('SELECT * FROM loans WHERE id = ? FOR UPDATE', [id]);
      if (!loanRows.length) {
        throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan not found.');
      }
      const loan = loanRows[0];
      if (loan.status !== 'REQUESTED') {
        throw new AppError(422, 'ALREADY_DECIDED', `Loan has already been ${loan.status.toLowerCase()}.`);
      }

      const [policyRows] = await conn.query(
        `SELECT p.*, pl.planType, pl.bonusRatePer1000
         FROM policies p
         JOIN plans pl ON pl.id = p.planId
         WHERE p.id = ?
         FOR UPDATE`,
        [loan.policyId]
      );
      if (!policyRows.length) {
        throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
      }

      const businessDate = await settingsService.getBusinessDate(conn);

      if (decision === 'REJECTED') {
        const cleanReason = (reason || '').trim();
        if (cleanReason.length < 3) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a reason to reject this loan.', {
            reason: 'Rejection reason must be at least 3 characters.',
          });
        }

        await conn.query(
          `UPDATE loans SET status = 'REJECTED', reason = ?, decidedBy = ? WHERE id = ?`,
          [cleanReason, user.id, id]
        );
        await auditService.log(conn, user.id, 'LOAN_REJECTED', 'loan', id, {
          policyId: loan.policyId,
          reason: cleanReason,
        });

        return fetchLoanDetail(conn, id, user, businessDate, true);
      }

      const elig = await computeLoanEligibility(conn, policyRows[0], businessDate, id);
      if (!elig.eligible) {
        throw new AppError(422, 'LOAN_NOT_ELIGIBLE', elig.reason);
      }

      const finalAmount =
        approvedAmount != null ? money(approvedAmount) : money(loan.principalRequested);

      if (!(finalAmount > 0) || finalAmount > elig.maxLoan) {
        throw new AppError(
          422,
          'EXCEEDS_MAX_LOAN',
          `Approved amount must be between ₹1 and maximum eligible loan ₹${elig.maxLoan.toFixed(2)}.`
        );
      }

      const approvalReason = (reason || '').trim() || 'Loan approved by claims officer';

      await conn.query(
        `UPDATE loans
         SET principalApproved = ?, principalOutstanding = ?, interestOutstanding = 0.00,
             interestAccruedUpto = ?, disbursedDate = ?, status = 'APPROVED', reason = ?, decidedBy = ?
         WHERE id = ?`,
        [finalAmount, finalAmount, businessDate, businessDate, approvalReason, user.id, id]
      );

      await conn.query(
        `INSERT INTO loanTransactions
           (loanId, type, amount, principalPart, interestPart, paymentMethod, referenceNumber, txnDate, createdBy)
         VALUES (?, 'DISBURSEMENT', ?, ?, 0.00, 'NET_BANKING', ?, ?, ?)`,
        [id, finalAmount, finalAmount, formatCode('LN', id), businessDate, user.id]
      );

      await auditService.log(conn, user.id, 'LOAN_APPROVED', 'loan', id, {
        policyId: loan.policyId,
        approvedAmount: finalAmount,
        businessDate,
      });

      return fetchLoanDetail(conn, id, user, businessDate, true);
    });
  },

  async repayLoan(id, { amount, paymentMethod, referenceNumber }, user) {
    return withTransaction(async (conn) => {
      const scope = scopeService.policyScope(user, 'p');
      const [rows] = await conn.query(
        `SELECT l.*
         FROM loans l
         JOIN policies p ON p.id = l.policyId
         WHERE l.id = ? AND ${scope.clause}
         FOR UPDATE`,
        [id, ...scope.params]
      );

      if (!rows.length) {
        throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan not found.');
      }
      const loan = rows[0];
      if (loan.status !== 'APPROVED') {
        throw new AppError(422, 'LOAN_NOT_ACTIVE', `Repayments are only allowed on APPROVED loans (current status: ${loan.status}).`);
      }

      const cleanRef = (referenceNumber || '').trim();
      if (user.role === 'CUSTOMER' && paymentMethod === 'CASH') {
        throw new AppError(422, 'PAYMENT_METHOD_NOT_ALLOWED', 'Customer repayments must use UPI, NET_BANKING, or CHEQUE.');
      }
      if (paymentMethod !== 'CASH' && !cleanRef) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a payment reference number.', {
          referenceNumber: 'Reference number is required for non-cash repayments.',
        });
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const repayment = repay(
        {
          principalOutstanding: Number(loan.principalOutstanding),
          interestOutstanding: Number(loan.interestOutstanding),
          interestAccruedUpto: loan.interestAccruedUpto || loan.disbursedDate || businessDate,
        },
        money(amount),
        businessDate
      );

      if (!repayment.ok) {
        throw new AppError(422, 'INVALID_REPAYMENT', repayment.error);
      }

      const nextStatus =
        repayment.principalOutstanding === 0 && repayment.interestOutstanding === 0
          ? 'CLOSED'
          : 'APPROVED';

      await conn.query(
        `UPDATE loans
         SET principalOutstanding = ?, interestOutstanding = ?, interestAccruedUpto = ?, status = ?
         WHERE id = ?`,
        [
          repayment.principalOutstanding,
          repayment.interestOutstanding,
          repayment.interestAccruedUpto,
          nextStatus,
          id,
        ]
      );

      await conn.query(
        `INSERT INTO loanTransactions
           (loanId, type, amount, principalPart, interestPart, paymentMethod, referenceNumber, txnDate, createdBy)
         VALUES (?, 'REPAYMENT', ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          money(amount),
          repayment.principalPart,
          repayment.interestPart,
          paymentMethod,
          cleanRef || null,
          businessDate,
          user.id,
        ]
      );

      await auditService.log(conn, user.id, 'LOAN_REPAYMENT', 'loan', id, {
        policyId: loan.policyId,
        amount: money(amount),
        interestPart: repayment.interestPart,
        principalPart: repayment.principalPart,
        status: nextStatus,
        businessDate,
      });

      return fetchLoanDetail(conn, id, user, businessDate, true);
    });
  },
};
