import { pool, withTransaction } from '../config/db.js';
import { claimAmount, splitPayout } from '../calculations/claimCalculation.js';
import { fullYearsPaid, graceDaysFor, isBeyondGrace } from '../calculations/statusRules.js';
import { paidUpValue } from '../calculations/benefitCalculation.js';
import { accrue } from '../calculations/loanCalculation.js';
import { d, money } from '../calculations/money.js';
import { AppError, formatCode, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';
import { settingsService } from './settingsService.js';
import { scopeService } from './scopeService.js';
import { statusService } from './statusService.js';
import { evaluateMaturityYears } from './maturityService.js';

export function getRequiredDocuments(causeCategory = 'NATURAL') {
  const docs = [
    'Duly filled Death Claim Form',
    'Original Death Certificate',
    'Original Policy Document',
    'Nominee Identity Proof (Aadhaar / PAN) and Bank Passbook / Cancelled Cheque',
  ];
  if (causeCategory === 'ACCIDENT') {
    docs.push('First Information Report (FIR)', 'Post-Mortem Report');
  }
  return docs;
}

export function resolveStateAtDeath({ policy, installments, graceDays, dateOfDeath }) {
  if (['SURRENDERED', 'FORECLOSED', 'MATURED', 'DEATHCLAIMED'].includes(policy.status)) {
    return { stateAtDeath: 'CLOSED', unpaidInstallment: 0, paidCountAtDeath: 0 };
  }

  const paidAtDeath = installments.filter(
    (i) => i.status === 'PAID' && i.paidDate && i.paidDate <= dateOfDeath
  );
  const unpaid = installments
    .filter((i) => i.dueDate <= dateOfDeath && (!i.paidDate || i.paidDate > dateOfDeath))
    .sort((a, b) => a.installmentNumber - b.installmentNumber);

  if (!unpaid.length) {
    return { stateAtDeath: 'IN_FORCE', unpaidInstallment: 0, paidCountAtDeath: paidAtDeath.length };
  }

  const oldest = unpaid[0];
  if (!isBeyondGrace(oldest.dueDate, dateOfDeath, graceDays)) {
    return {
      stateAtDeath: 'IN_GRACE',
      unpaidInstallment: Number(oldest.amount),
      paidCountAtDeath: paidAtDeath.length,
    };
  }

  const yearsPaid = fullYearsPaid(paidAtDeath.length, policy.paymentMode);
  return {
    stateAtDeath: yearsPaid >= 3 ? 'PAID_UP' : 'LAPSED',
    unpaidInstallment: 0,
    paidCountAtDeath: paidAtDeath.length,
  };
}

async function computeClaimProjection(conn, policy, dateOfDeath, causeCategory, asOfLoanDate) {
  const db = conn || pool;
  const [installments] = await db.query(
    `SELECT installmentNumber, dueDate, paidDate, status, amount
     FROM installments
     WHERE policyId = ?
     ORDER BY installmentNumber ASC`,
    [policy.id]
  );

  const grace = graceDaysFor(
    { graceDays: policy.graceDays, graceDaysMonthly: policy.graceDaysMonthly },
    policy.paymentMode
  );
  const { stateAtDeath, unpaidInstallment, paidCountAtDeath } = resolveStateAtDeath({
    policy,
    installments,
    graceDays: grace,
    dateOfDeath,
  });

  const [lapseRows] = await db.query(
    `SELECT 1 FROM policyStatusHistory WHERE policyId = ? AND toStatus IN ('LAPSED', 'PAID_UP') LIMIT 1`,
    [policy.id]
  );
  const mat = evaluateMaturityYears({
    policy,
    installments,
    everLapsed: lapseRows.length > 0,
    asOnDate: dateOfDeath,
  });

  const yearsPaid = fullYearsPaid(paidCountAtDeath, policy.paymentMode);
  const pu = paidUpValue({
    planType: policy.planType,
    sumAssured: Number(policy.sumAssured),
    bonusRatePer1000: Number(policy.bonusRatePer1000),
    termYears: Number(policy.termYears),
    yearsPaid,
  });

  const premiumsPaid = installments
    .filter((i) => i.status === 'PAID' && i.paidDate && i.paidDate <= dateOfDeath)
    .reduce((acc, i) => acc + Number(i.amount), 0);

  let loanOutstanding = 0;
  let openLoan = null;
  const [loans] = await db.query(
    `SELECT * FROM loans WHERE policyId = ? AND status = 'APPROVED' LIMIT 1`,
    [policy.id]
  );
  if (loans.length) {
    openLoan = loans[0];
    const accrued = accrue(
      {
        principalOutstanding: Number(openLoan.principalOutstanding),
        interestOutstanding: Number(openLoan.interestOutstanding),
        interestAccruedUpto: openLoan.interestAccruedUpto || openLoan.disbursedDate,
      },
      asOfLoanDate
    );
    loanOutstanding = accrued.totalOutstanding;
  }

  const calc = claimAmount({
    stateAtDeath,
    sumAssured: Number(policy.sumAssured),
    bonusEarned: policy.planType === 'TERM' ? 0 : mat.totalBonus,
    paidUpTotal: pu.total,
    unpaidInstallment,
    premiumsPaid,
    loanOutstanding,
    dateOfDeath,
    commencementDate: policy.commencementDate,
    lastRevivalDate: policy.lastRevivalDate,
    isSuicide: causeCategory === 'SUICIDE',
  });

  return { stateAtDeath, calc, loanOutstanding, openLoan };
}

export const claimService = {
  documents(causeCategory) {
    return {
      causeCategory: causeCategory || 'NATURAL',
      documents: getRequiredDocuments(causeCategory),
    };
  },

  async create(user, { policyId, dateOfDeath, causeCategory, causeOfDeath }) {
    return withTransaction(async (conn) => {
      const scope = scopeService.policyScope(user, 'p');
      const [policies] = await conn.query(
        `SELECT p.*, pl.planType, pl.bonusRatePer1000, pl.graceDays, pl.graceDaysMonthly
         FROM policies p
         JOIN plans pl ON pl.id = p.planId
         WHERE p.id = ? AND ${scope.clause}
         FOR UPDATE`,
        [policyId, ...scope.params]
      );
      if (!policies.length) {
        throw new AppError(404, 'POLICY_NOT_FOUND', 'Policy not found.');
      }
      const policy = policies[0];
      const businessDate = await settingsService.getBusinessDate(conn);

      if (dateOfDeath > businessDate) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Date of death cannot be after the current business date.', {
          dateOfDeath: 'Cannot be in the future.',
        });
      }
      if (dateOfDeath < policy.commencementDate) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Date of death cannot be before policy commencement.', {
          dateOfDeath: `Must be on or after ${policy.commencementDate}.`,
        });
      }

      if (['SURRENDERED', 'FORECLOSED', 'MATURED', 'DEATHCLAIMED'].includes(policy.status)) {
        throw new AppError(422, 'POLICY_CLOSED', `Cannot register a claim when policy status is ${policy.status}.`);
      }

      const [existing] = await conn.query(
        `SELECT id FROM deathClaims WHERE policyId = ? AND status <> 'REJECTED' LIMIT 1`,
        [policyId]
      );
      if (existing.length) {
        throw new AppError(409, 'CLAIM_EXISTS', 'An active or approved death claim already exists for this policy.');
      }

      const { stateAtDeath, calc } = await computeClaimProjection(conn, policy, dateOfDeath, causeCategory, businessDate);

      const [res] = await conn.query(
        `INSERT INTO deathClaims
           (claimNumber, policyId, dateOfDeath, causeCategory, causeOfDeath, stateAtDeath, isEarlyClaim,
            grossAmount, loanDeducted, netPayable, status, registeredBy)
         VALUES ('TEMP', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REGISTERED', ?)`,
        [
          policyId,
          dateOfDeath,
          causeCategory,
          causeOfDeath.trim(),
          stateAtDeath,
          calc.isEarlyClaim,
          calc.grossAmount,
          calc.loanDeducted,
          calc.netPayable,
          user.id,
        ]
      );
      const claimId = res.insertId;
      const claimNumber = formatCode('CL', claimId);
      await conn.query('UPDATE deathClaims SET claimNumber = ? WHERE id = ?', [claimNumber, claimId]);

      await auditService.log(conn, user.id, 'CLAIM_REGISTERED', 'deathClaim', claimId, {
        claimNumber,
        policyId,
        stateAtDeath,
        ...calc,
      });

      return {
        id: claimId,
        claimNumber,
        policyId,
        policyNumber: policy.policyNumber,
        dateOfDeath,
        causeCategory,
        stateAtDeath,
        status: 'REGISTERED',
        documents: getRequiredDocuments(causeCategory),
        ...calc,
      };
    });
  },

  async list(user, query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const scope = scopeService.policyScope(user, 'p');
    const where = [scope.clause];
    const params = [...scope.params];

    if (query.status && ['REGISTERED', 'APPROVED', 'REJECTED'].includes(query.status)) {
      where.push('dc.status = ?');
      params.push(query.status);
    }
    if (query.policyId) {
      where.push('dc.policyId = ?');
      params.push(Number(query.policyId));
    }
    if (search) {
      where.push('(dc.claimNumber LIKE ? OR p.policyNumber LIKE ? OR prp.fullName LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM deathClaims dc
       JOIN policies p ON p.id = dc.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT dc.*, p.policyNumber, prp.fullName AS proposerName, pl.name AS planName
       FROM deathClaims dc
       JOIN policies p ON p.id = dc.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       JOIN plans pl ON pl.id = p.planId
       WHERE ${whereSql}
       ORDER BY dc.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map((r) => ({
        ...r,
        grossAmount: Number(r.grossAmount),
        loanDeducted: Number(r.loanDeducted),
        netPayable: Number(r.netPayable),
      })),
      total: countRow.total,
      page,
      limit,
    };
  },

  async getById(user, claimId) {
    const scope = scopeService.policyScope(user, 'p');
    const [rows] = await pool.query(
      `SELECT dc.*, p.policyNumber, p.proposalId, p.sumAssured, p.termYears, p.paymentMode,
              p.commencementDate, p.lastRevivalDate, p.status AS policyStatus,
              prp.fullName AS proposerName, pl.name AS planName, pl.planType, pl.bonusRatePer1000,
              pl.graceDays, pl.graceDaysMonthly
       FROM deathClaims dc
       JOIN policies p ON p.id = dc.policyId
       JOIN proposers prp ON prp.id = p.proposerId
       JOIN plans pl ON pl.id = p.planId
       WHERE dc.id = ? AND ${scope.clause}
       LIMIT 1`,
      [claimId, ...scope.params]
    );
    if (!rows.length) {
      throw new AppError(404, 'CLAIM_NOT_FOUND', 'Death claim not found.');
    }

    const claim = rows[0];
    const businessDate = await settingsService.getBusinessDate();
    const { calc, loanOutstanding } = await computeClaimProjection(
      null,
      { ...claim, id: claim.policyId },
      claim.dateOfDeath,
      claim.causeCategory,
      businessDate
    );

    const [nominees] = await pool.query(
      `SELECT id, fullName, relation, dateOfBirth, sharePercent, isDeceased, appointeeName, appointeeRelation
       FROM nominees WHERE proposalId = ?`,
      [claim.proposalId]
    );

    const payoutPreview =
      claim.status === 'APPROVED'
        ? (
            await pool.query(
              `SELECT nomineeId, payeeName, sharePercent, amount FROM payouts WHERE payoutType = 'DEATH' AND referenceId = ?`,
              [claim.id]
            )
          )[0].map((p) => ({ ...p, sharePercent: Number(p.sharePercent), amount: Number(p.amount) }))
        : splitPayout(calc.netPayable, nominees, claim.dateOfDeath);

    return {
      ...claim,
      grossAmount: claim.status === 'REGISTERED' ? calc.grossAmount : Number(claim.grossAmount),
      loanDeducted: claim.status === 'REGISTERED' ? calc.loanDeducted : Number(claim.loanDeducted),
      netPayable: claim.status === 'REGISTERED' ? calc.netPayable : Number(claim.netPayable),
      loanOutstanding,
      payable: calc.payable,
      nominees: nominees.map((n) => ({ ...n, sharePercent: Number(n.sharePercent) })),
      payoutPreview,
      documents: getRequiredDocuments(claim.causeCategory),
    };
  },

  async markNomineeDeceased(user, nomineeId, isDeceased = true) {
    const [rows] = await pool.query('SELECT id, fullName FROM nominees WHERE id = ? LIMIT 1', [nomineeId]);
    if (!rows.length) {
      throw new AppError(404, 'NOMINEE_NOT_FOUND', 'Nominee not found.');
    }
    await pool.query('UPDATE nominees SET isDeceased = ? WHERE id = ?', [Boolean(isDeceased), nomineeId]);
    await auditService.log(null, user.id, 'NOMINEE_DECEASED_UPDATED', 'nominee', nomineeId, {
      isDeceased: Boolean(isDeceased),
    });
    return { id: nomineeId, isDeceased: Boolean(isDeceased) };
  },

  async decide(user, claimId, { decision, reason, reviewNote, investigated }) {
    return withTransaction(async (conn) => {
      const [claims] = await conn.query('SELECT * FROM deathClaims WHERE id = ? FOR UPDATE', [claimId]);
      if (!claims.length) {
        throw new AppError(404, 'CLAIM_NOT_FOUND', 'Death claim not found.');
      }
      const claim = claims[0];
      if (claim.status !== 'REGISTERED') {
        throw new AppError(422, 'INVALID_STATE', `Claim is already ${claim.status}.`);
      }

      if (decision === 'REJECTED') {
        const note = (reviewNote || reason || '').trim();
        if (note.length < 3) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Please provide a rejection reason.', {
            reviewNote: 'Reason is required when rejecting a claim.',
          });
        }
        await conn.query(
          `UPDATE deathClaims SET status = 'REJECTED', reviewNote = ?, decidedBy = ? WHERE id = ?`,
          [note, user.id, claimId]
        );
        await auditService.log(conn, user.id, 'CLAIM_REJECTED', 'deathClaim', claimId, { note });
        return { id: claimId, status: 'REJECTED', reviewNote: note };
      }

      // APPROVED
      const [policies] = await conn.query(
        `SELECT p.*, pl.planType, pl.bonusRatePer1000, pl.graceDays, pl.graceDaysMonthly
         FROM policies p
         JOIN plans pl ON pl.id = p.planId
         WHERE p.id = ?
         FOR UPDATE`,
        [claim.policyId]
      );
      const policy = policies[0];
      const businessDate = await settingsService.getBusinessDate(conn);

      const { calc, openLoan } = await computeClaimProjection(
        conn,
        policy,
        claim.dateOfDeath,
        claim.causeCategory,
        businessDate
      );

      if (!calc.payable) {
        throw new AppError(
          422,
          'CLAIM_NOT_PAYABLE',
          `Claim is not payable (state at death: ${claim.stateAtDeath}). It can only be rejected.`
        );
      }

      const note = (reviewNote || '').trim();
      if (claim.isEarlyClaim) {
        if (note.length < 20 || !investigated) {
          throw new AppError(
            400,
            'EARLY_CLAIM_CHECK_REQUIRED',
            'Early claims require an investigation confirmation and a review note of at least 20 characters.',
            {
              reviewNote: note.length < 20 ? 'Enter at least 20 characters.' : undefined,
              investigated: !investigated ? 'Confirm investigation checkbox.' : undefined,
            }
          );
        }
      }

      const [nominees] = await conn.query(
        `SELECT id, fullName, dateOfBirth, sharePercent, isDeceased, appointeeName
         FROM nominees WHERE proposalId = ?`,
        [policy.proposalId]
      );

      const payoutRows = splitPayout(calc.netPayable, nominees, claim.dateOfDeath);
      if (!payoutRows.length) {
        throw new AppError(
          422,
          'ALL_NOMINEES_DECEASED',
          'All nominees are marked deceased. Claim approval is blocked and flagged for manual legal review.'
        );
      }

      if (openLoan && calc.loanDeducted > 0) {
        const accrued = accrue(
          {
            principalOutstanding: Number(openLoan.principalOutstanding),
            interestOutstanding: Number(openLoan.interestOutstanding),
            interestAccruedUpto: openLoan.interestAccruedUpto || openLoan.disbursedDate,
          },
          businessDate
        );
        const interestPart = Math.min(calc.loanDeducted, accrued.interestOutstanding);
        const principalPart = money(d(calc.loanDeducted).minus(interestPart));
        const remPrincipal = Math.max(0, money(d(accrued.principalOutstanding).minus(principalPart)));
        const remInterest = Math.max(0, money(d(accrued.interestOutstanding).minus(interestPart)));

        await conn.query(
          `UPDATE loans
           SET principalOutstanding = ?, interestOutstanding = ?, interestAccruedUpto = ?, status = 'CLOSED'
           WHERE id = ?`,
          [remPrincipal, remInterest, businessDate, openLoan.id]
        );
        await conn.query(
          `INSERT INTO loanTransactions (loanId, type, amount, principalPart, interestPart, paymentMethod, referenceNumber, txnDate, createdBy)
           VALUES (?, 'RECOVERY', ?, ?, ?, 'CLAIM_OFFSET', ?, ?, ?)`,
          [openLoan.id, calc.loanDeducted, principalPart, interestPart, claim.claimNumber, businessDate, user.id]
        );
      }

      for (const p of payoutRows) {
        await conn.query(
          `INSERT INTO payouts (policyId, payoutType, referenceId, nomineeId, payeeName, sharePercent, amount, businessDate, createdBy)
           VALUES (?, 'DEATH', ?, ?, ?, ?, ?, ?, ?)`,
          [policy.id, claim.id, p.nomineeId, p.payeeName, p.sharePercent, p.amount, businessDate, user.id]
        );
      }

      await statusService.changeStatus(
        conn,
        policy.id,
        'DEATHCLAIMED',
        `Death claim ${claim.claimNumber} approved`,
        user.id
      );

      await conn.query(
        `UPDATE deathClaims
         SET status = 'APPROVED', grossAmount = ?, loanDeducted = ?, netPayable = ?, reviewNote = ?, decidedBy = ?
         WHERE id = ?`,
        [calc.grossAmount, calc.loanDeducted, calc.netPayable, note || null, user.id, claimId]
      );

      await auditService.log(conn, user.id, 'CLAIM_APPROVED', 'deathClaim', claimId, {
        claimNumber: claim.claimNumber,
        grossAmount: calc.grossAmount,
        loanDeducted: calc.loanDeducted,
        netPayable: calc.netPayable,
        payouts: payoutRows,
      });

      return {
        id: claimId,
        claimNumber: claim.claimNumber,
        status: 'APPROVED',
        ...calc,
        payouts: payoutRows,
      };
    });
  },
};
