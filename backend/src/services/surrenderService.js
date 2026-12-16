import { pool, withTransaction } from '../config/db.js';
import { d, money, PER_YEAR } from '../calculations/money.js';
import { paidUpValue } from '../calculations/benefitCalculation.js';
import { accrue } from '../calculations/loanCalculation.js';
import { canMove, fullYearsPaid } from '../calculations/statusRules.js';
import { surrenderValue } from '../calculations/surrenderCalculation.js';
import { AppError, formatCode, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';
import { scopeService } from './scopeService.js';
import { settingsService } from './settingsService.js';
import { statusService } from './statusService.js';

/**
 * Computes installment history, surrender calculation, and active loan balance
 * for a policy as of `businessDate`. Shared by surrenderService, loanService,
 * and foreclosureJob to keep BR-12/BR-13 evaluation identical.
 */
export async function computePolicySurrenderSnapshot(conn, policy, businessDate) {
  const perYear = PER_YEAR[policy.paymentMode];
  const [instRows] = await conn.query(
    `SELECT
       SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paidCount,
       COALESCE(SUM(CASE WHEN status = 'PAID' AND installmentNumber > ? THEN amount ELSE 0 END), 0) AS premiumsPaidExcludingFirstYear
     FROM installments
     WHERE policyId = ?`,
    [perYear, policy.id]
  );

  const inst = instRows[0] || { paidCount: 0, premiumsPaidExcludingFirstYear: 0 };
  const paidCount = Number(inst.paidCount || 0);
  const yearsPaid = fullYearsPaid(paidCount, policy.paymentMode);
  const premiumsPaidExcludingFirstYear = money(inst.premiumsPaidExcludingFirstYear || 0);

  const sv = surrenderValue({
    yearsPaid,
    premiumsPaidExcludingFirstYear,
    planType: policy.planType,
    sumAssured: Number(policy.sumAssured),
    bonusRatePer1000: Number(policy.bonusRatePer1000),
    termYears: Number(policy.termYears),
  });

  const pu = paidUpValue({
    planType: policy.planType,
    sumAssured: Number(policy.sumAssured),
    bonusRatePer1000: Number(policy.bonusRatePer1000),
    termYears: Number(policy.termYears),
    yearsPaid,
  });

  const [loanRows] = await conn.query(
    `SELECT * FROM loans WHERE policyId = ? AND status = 'APPROVED' ORDER BY id DESC LIMIT 1`,
    [policy.id]
  );

  const activeLoan = loanRows[0] || null;
  const accruedLoan = activeLoan
    ? accrue(
        {
          principalOutstanding: Number(activeLoan.principalOutstanding || 0),
          interestOutstanding: Number(activeLoan.interestOutstanding || 0),
          interestAccruedUpto: activeLoan.interestAccruedUpto || activeLoan.disbursedDate || businessDate,
        },
        businessDate
      )
    : null;
  const loanOutstanding = accruedLoan ? accruedLoan.totalOutstanding : 0;

  let eligible = true;
  let error = null;

  if (policy.planType === 'TERM') {
    eligible = false;
    error = sv.error || 'Term plans have no surrender value';
  } else if (!canMove(policy.status, 'SURRENDERED')) {
    eligible = false;
    error = `Only IN_FORCE or PAID_UP policies can be surrendered (current status: ${policy.status}).`;
  } else if (!sv.ok) {
    eligible = false;
    error = sv.error;
  }

  const grossSurrender = eligible ? sv.surrenderValue : 0;
  const loanDeducted = eligible ? Math.min(grossSurrender, loanOutstanding) : 0;
  const netPayable = eligible ? money(d(grossSurrender).minus(loanDeducted)) : 0;

  return {
    eligible,
    error,
    yearsPaid,
    paidCount,
    premiumsPaidExcludingFirstYear,
    sv,
    paidUp: pu,
    activeLoan,
    accruedLoan,
    loanOutstanding,
    loanDeducted,
    netPayable,
  };
}

function normalizeSurrenderRow(row) {
  if (!row) return null;
  return {
    ...row,
    gsv: Number(row.gsv),
    ssv: Number(row.ssv),
    surrenderValue: Number(row.surrenderValue),
    loanDeducted: Number(row.loanDeducted),
    netPayable: Number(row.netPayable),
  };
}

async function fetchSurrenderRow(conn, id) {
  const [rows] = await conn.query(
    `SELECT sr.*, p.policyNumber, p.status AS policyStatus, pl.name AS planName, prp.fullName AS proposerName
     FROM surrenderRequests sr
     JOIN policies p ON p.id = sr.policyId
     JOIN plans pl ON pl.id = p.planId
     JOIN proposers prp ON prp.id = p.proposerId
     WHERE sr.id = ?
     LIMIT 1`,
    [id]
  );
  return normalizeSurrenderRow(rows[0] || null);
}

export const surrenderService = {
  async getValue(policyId, user) {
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
    const snap = await computePolicySurrenderSnapshot(pool, rows[0], businessDate);

    if (!snap.eligible) {
      return {
        ok: false,
        eligible: false,
        error: snap.error,
        yearsPaid: snap.yearsPaid,
        gsv: 0,
        ssv: 0,
        factor: 0,
        surrenderValue: 0,
        paidUpSumAssured: snap.paidUp.paidUpSumAssured,
        bonus: snap.paidUp.bonus,
        loanOutstanding: snap.loanOutstanding,
        netPayable: 0,
      };
    }

    return {
      ...snap.sv,
      eligible: true,
      paidUpSumAssured: snap.paidUp.paidUpSumAssured,
      bonus: snap.paidUp.bonus,
      loanOutstanding: snap.loanOutstanding,
      netPayable: snap.netPayable,
    };
  },

  async createRequest({ policyId, reason }, user) {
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

      const [openClaims] = await conn.query(
        `SELECT id FROM deathClaims WHERE policyId = ? AND status = 'REGISTERED' LIMIT 1`,
        [policyId]
      );
      if (openClaims.length) {
        throw new AppError(422, 'OPEN_CLAIM_EXISTS', 'Cannot request surrender while a death claim is pending review.');
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const snap = await computePolicySurrenderSnapshot(conn, rows[0], businessDate);

      if (!snap.eligible) {
        throw new AppError(422, 'SURRENDER_NOT_ELIGIBLE', snap.error);
      }

      const [pending] = await conn.query(
        `SELECT id FROM surrenderRequests WHERE policyId = ? AND status = 'PENDING' FOR UPDATE`,
        [policyId]
      );
      if (pending.length) {
        throw new AppError(409, 'SURRENDER_ALREADY_PENDING', 'A surrender request is already pending for this policy.');
      }

      const [ins] = await conn.query(
        `INSERT INTO surrenderRequests
           (policyId, requestDate, gsv, ssv, surrenderValue, loanDeducted, netPayable, status, reason, requestedBy)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`,
        [
          policyId,
          businessDate,
          snap.sv.gsv,
          snap.sv.ssv,
          snap.sv.surrenderValue,
          snap.loanDeducted,
          snap.netPayable,
          reason ? reason.trim() : null,
          user.id,
        ]
      );

      await auditService.log(conn, user.id, 'SURRENDER_REQUESTED', 'surrenderRequest', ins.insertId, {
        policyId,
        requestDate: businessDate,
        surrenderValue: snap.sv.surrenderValue,
        loanDeducted: snap.loanDeducted,
        netPayable: snap.netPayable,
      });

      return fetchSurrenderRow(conn, ins.insertId);
    });
  },

  async listRequests(query, user) {
    const { page, limit, offset, search } = parsePagination(query);
    const scope = scopeService.policyScope(user, 'p');

    const conditions = [scope.clause];
    const params = [...scope.params];

    if (query.policyId) {
      conditions.push('sr.policyId = ?');
      params.push(Number(query.policyId));
    }
    if (query.status) {
      conditions.push('sr.status = ?');
      params.push(query.status);
    }
    if (search) {
      conditions.push('(p.policyNumber LIKE ? OR prp.fullName LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.join(' AND ');

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM surrenderRequests sr
       JOIN policies p ON p.id = sr.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       WHERE ${where}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT sr.*, p.policyNumber, p.status AS policyStatus, pl.name AS planName, prp.fullName AS proposerName
       FROM surrenderRequests sr
       JOIN policies p ON p.id = sr.policyId
       JOIN plans pl ON pl.id = p.planId
       JOIN proposers prp ON prp.id = p.proposerId
       WHERE ${where}
       ORDER BY sr.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map(normalizeSurrenderRow),
      total: Number(countRows[0]?.total || 0),
      page,
      limit,
    };
  },

  async decideRequest(id, { decision, reason }, user) {
    return withTransaction(async (conn) => {
      const [reqRows] = await conn.query('SELECT * FROM surrenderRequests WHERE id = ? FOR UPDATE', [id]);
      if (!reqRows.length) {
        throw new AppError(404, 'SURRENDER_NOT_FOUND', 'Surrender request not found.');
      }
      const sr = reqRows[0];
      if (sr.status !== 'PENDING') {
        throw new AppError(422, 'ALREADY_DECIDED', `Surrender request has already been ${sr.status.toLowerCase()}.`);
      }

      const [policyRows] = await conn.query(
        `SELECT p.*, pl.planType, pl.bonusRatePer1000, prp.fullName AS proposerName
         FROM policies p
         JOIN plans pl ON pl.id = p.planId
         JOIN proposers prp ON prp.id = p.proposerId
         WHERE p.id = ?
         FOR UPDATE`,
        [sr.policyId]
      );
      if (!policyRows.length) {
        throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
      }
      const policy = policyRows[0];

      if (decision === 'REJECTED') {
        const cleanReason = (reason || '').trim();
        if (cleanReason.length < 3) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a reason to reject this surrender.', {
            reason: 'Rejection reason must be at least 3 characters.',
          });
        }
        await conn.query(
          `UPDATE surrenderRequests SET status = 'REJECTED', reason = ?, decidedBy = ? WHERE id = ?`,
          [cleanReason, user.id, id]
        );
        await auditService.log(conn, user.id, 'SURRENDER_REJECTED', 'surrenderRequest', id, {
          policyId: policy.id,
          reason: cleanReason,
        });
        return fetchSurrenderRow(conn, id);
      }

      const [openClaims] = await conn.query(
        `SELECT id FROM deathClaims WHERE policyId = ? AND status = 'REGISTERED' LIMIT 1`,
        [policy.id]
      );
      if (openClaims.length) {
        throw new AppError(422, 'OPEN_CLAIM_EXISTS', 'Cannot approve surrender while a death claim is pending review.');
      }

      const businessDate = await settingsService.getBusinessDate(conn);
      const snap = await computePolicySurrenderSnapshot(conn, policy, businessDate);
      if (!snap.eligible) {
        throw new AppError(422, 'SURRENDER_NOT_ELIGIBLE', snap.error);
      }

      const approvalReason = (reason || '').trim() || 'Surrender approved by claims officer';

      if (snap.activeLoan) {
        const [lockedLoans] = await conn.query('SELECT * FROM loans WHERE id = ? FOR UPDATE', [snap.activeLoan.id]);
        const lockedLoan = lockedLoans[0];
        if (lockedLoan && lockedLoan.status === 'APPROVED') {
          const accrued = accrue(lockedLoan, businessDate);
          const recoveryAmount = snap.loanDeducted;
          const interestPart = Math.min(recoveryAmount, accrued.interestOutstanding);
          const principalPart = money(d(recoveryAmount).minus(interestPart));

          if (recoveryAmount > 0) {
            await conn.query(
              `INSERT INTO loanTransactions
                 (loanId, type, amount, principalPart, interestPart, paymentMethod, referenceNumber, txnDate, createdBy)
               VALUES (?, 'RECOVERY', ?, ?, ?, 'SURRENDER_OFFSET', ?, ?, ?)`,
              [lockedLoan.id, recoveryAmount, principalPart, interestPart, formatCode('SR', id), businessDate, user.id]
            );
          }

          await conn.query(
            `UPDATE loans
             SET principalOutstanding = 0, interestOutstanding = 0, interestAccruedUpto = ?,
                 status = 'CLOSED', reason = 'Recovered on policy surrender'
             WHERE id = ?`,
            [businessDate, lockedLoan.id]
          );
        }
      }

      await conn.query(
        `UPDATE loans
         SET status = 'REJECTED', reason = 'Policy surrendered', decidedBy = ?
         WHERE policyId = ? AND status = 'REQUESTED'`,
        [user.id, policy.id]
      );

      await conn.query(
        `UPDATE surrenderRequests
         SET gsv = ?, ssv = ?, surrenderValue = ?, loanDeducted = ?, netPayable = ?,
             status = 'APPROVED', reason = ?, decidedBy = ?
         WHERE id = ?`,
        [
          snap.sv.gsv,
          snap.sv.ssv,
          snap.sv.surrenderValue,
          snap.loanDeducted,
          snap.netPayable,
          approvalReason,
          user.id,
          id,
        ]
      );

      await conn.query(
        `INSERT INTO payouts
           (policyId, payoutType, referenceId, nomineeId, payeeName, sharePercent, amount, businessDate, createdBy)
         VALUES (?, 'SURRENDER', ?, NULL, ?, 100.00, ?, ?, ?)`,
        [policy.id, id, policy.proposerName, snap.netPayable, businessDate, user.id]
      );

      await statusService.changeStatus(conn, policy.id, 'SURRENDERED', approvalReason, user.id);

      await auditService.log(conn, user.id, 'SURRENDER_APPROVED', 'surrenderRequest', id, {
        policyId: policy.id,
        surrenderValue: snap.sv.surrenderValue,
        loanDeducted: snap.loanDeducted,
        netPayable: snap.netPayable,
        businessDate,
      });

      return fetchSurrenderRow(conn, id);
    });
  },
};
