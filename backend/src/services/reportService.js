import { pool } from '../config/db.js';
import { d, daysBetween, money } from '../calculations/money.js';
import { accrue } from '../calculations/loanCalculation.js';
import { graceDaysFor, isBeyondGrace } from '../calculations/statusRules.js';
import { AppError, formatCode } from '../utils/response.js';
import { scopeService } from './scopeService.js';
import { settingsService } from './settingsService.js';

export const REPORT_TYPES = ['premiumDue', 'collection', 'lapsedRevived', 'loanLedger', 'claimsPaid'];

export function getMonthBounds(monthStr) {
  const [yearStr, monStr] = monthStr.split('-');
  const year = Number(yearStr);
  const mon = Number(monStr);
  const from = `${monthStr}-01`;
  const lastDay = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const to = `${monthStr}-${String(lastDay).padStart(2, '0')}`;
  return { from, to };
}

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv({ columns, rows }) {
  const headerLine = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const bodyLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key])).join(',')
  );
  return [headerLine, ...bodyLines].join('\n');
}

function appendPlanAgentFilter(conditions, params, user, planCol, agentCol, filters = {}) {
  if (filters.planId) {
    conditions.push(`${planCol} = ?`);
    params.push(Number(filters.planId));
  }
  if (filters.agentId && user.role !== 'AGENT') {
    conditions.push(`${agentCol} = ?`);
    params.push(Number(filters.agentId));
  }
  if (filters.agentId && user.role === 'AGENT' && Number(filters.agentId) !== user.id) {
    conditions.push('1=0');
  }
}

/**
 * Shared metric query: policies issued (by commencementDate) in [from, to].
 */
export async function queryPoliciesIssuedCount(conn, { user, from, to, planId, agentId }) {
  const scope = scopeService.policyScope(user, 'p');
  const conditions = [scope.clause, 'p.commencementDate BETWEEN ? AND ?'];
  const params = [...scope.params, from, to];
  appendPlanAgentFilter(conditions, params, user, 'p.planId', 'p.agentId', { planId, agentId });

  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM policies p WHERE ${conditions.join(' AND ')}`,
    params
  );
  return Number(rows[0]?.cnt || 0);
}

/**
 * Shared metric query: open death claims currently in REGISTERED state.
 */
export async function queryOpenClaimsCount(conn, { user, planId, agentId }) {
  const scope = scopeService.policyScope(user, 'p');
  const conditions = [scope.clause, `dc.status = 'REGISTERED'`];
  const params = [...scope.params];
  appendPlanAgentFilter(conditions, params, user, 'p.planId', 'p.agentId', { planId, agentId });

  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt
     FROM deathClaims dc
     JOIN policies p ON p.id = dc.policyId
     WHERE ${conditions.join(' AND ')}`,
    params
  );
  return Number(rows[0]?.cnt || 0);
}

/**
 * Shared report & dashboard query for FR-11 / FR-25 / FR-26 overdue/due premiums.
 * When `from` and `to` are both omitted, returns currently overdue installments
 * (`i.dueDate < businessDate` on IN_FORCE policies) so dashboard count == report total.
 */
export async function queryPremiumDueReport(conn, { user, businessDate, from, to, planId, agentId }) {
  const scope = scopeService.policyScope(user, 'p');
  const conditions = [scope.clause, `i.status = 'DUE'`, `p.status = 'IN_FORCE'`];
  const params = [...scope.params];

  if (!from && !to) {
    conditions.push('i.dueDate < ?');
    params.push(businessDate);
  } else {
    if (from) {
      conditions.push('i.dueDate >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('i.dueDate <= ?');
      params.push(to);
    }
  }

  appendPlanAgentFilter(conditions, params, user, 'p.planId', 'p.agentId', { planId, agentId });

  const [rows] = await conn.query(
    `SELECT i.id, i.policyId, i.installmentNumber, i.dueDate, i.amount,
            p.policyNumber, p.paymentMode, pl.name AS planName, pl.graceDays, pl.graceDaysMonthly,
            prp.fullName AS proposerName, COALESCE(ag.fullName, 'Direct') AS agentName
     FROM installments i
     JOIN policies p ON p.id = i.policyId
     JOIN plans pl ON pl.id = p.planId
     JOIN proposers prp ON prp.id = p.proposerId
     LEFT JOIN users ag ON ag.id = p.agentId
     WHERE ${conditions.join(' AND ')}
     ORDER BY i.dueDate ASC, i.id ASC`,
    params
  );

  let totalAmount = d(0);
  const formatted = rows.map((r) => {
    const overdueDays = Math.max(0, daysBetween(r.dueDate, businessDate));
    const grace = graceDaysFor({ graceDays: r.graceDays, graceDaysMonthly: r.graceDaysMonthly }, r.paymentMode);
    let lapseRisk = 'NONE';
    if (r.dueDate < businessDate) {
      lapseRisk = isBeyondGrace(r.dueDate, businessDate, grace) ? 'PAST_GRACE' : 'IN_GRACE';
    }
    const amt = money(r.amount);
    totalAmount = totalAmount.plus(amt);
    return {
      id: r.id,
      policyId: r.policyId,
      policyNumber: r.policyNumber,
      proposerName: r.proposerName,
      planName: r.planName,
      agentName: r.agentName,
      installmentNumber: r.installmentNumber,
      dueDate: r.dueDate,
      amount: amt,
      daysOverdue: overdueDays,
      lapseRisk,
    };
  });

  return {
    columns: [
      { key: 'policyNumber', label: 'Policy #', type: 'text' },
      { key: 'proposerName', label: 'Proposer', type: 'text' },
      { key: 'planName', label: 'Plan', type: 'text' },
      { key: 'agentName', label: 'Agent', type: 'text' },
      { key: 'installmentNumber', label: 'Inst #', type: 'number' },
      { key: 'dueDate', label: 'Due Date', type: 'date' },
      { key: 'amount', label: 'Amount', type: 'money' },
      { key: 'daysOverdue', label: 'Days Overdue', type: 'number' },
      { key: 'lapseRisk', label: 'Lapse Risk', type: 'text' },
    ],
    rows: formatted,
    totals: {
      count: formatted.length,
      amount: money(totalAmount),
    },
  };
}

/**
 * Shared report & dashboard query for receipts collected in period.
 * Includes first premiums and negative reversal receipts (NFR-3).
 */
export async function queryCollectionReport(conn, { user, businessDate, from, to, planId, agentId }) {
  const defaults = getMonthBounds(businessDate.slice(0, 7));
  const effFrom = from || (!to ? defaults.from : null);
  const effTo = to || (!from ? defaults.to : null);

  const conditions = [];
  const params = [];

  if (user.role === 'AGENT') {
    conditions.push('COALESCE(p.agentId, pr.agentId) = ?');
    params.push(user.id);
  }
  if (effFrom) {
    conditions.push('r.receiptDate >= ?');
    params.push(effFrom);
  }
  if (effTo) {
    conditions.push('r.receiptDate <= ?');
    params.push(effTo);
  }

  appendPlanAgentFilter(conditions, params, user, 'COALESCE(p.planId, pr.planId)', 'COALESCE(p.agentId, pr.agentId)', {
    planId,
    agentId,
  });

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await conn.query(
    `SELECT r.id, r.receiptNumber, r.receiptDate, r.receiptType, r.paymentMethod, r.amount,
            COALESCE(p.policyNumber, pr.proposalNumber) AS policyNumber,
            prp.fullName AS proposerName, pl.name AS planName, COALESCE(ag.fullName, 'Direct') AS agentName
     FROM receipts r
     LEFT JOIN policies p ON p.id = r.policyId
     LEFT JOIN proposals pr ON pr.id = COALESCE(r.proposalId, p.proposalId)
     JOIN plans pl ON pl.id = COALESCE(p.planId, pr.planId)
     JOIN proposers prp ON prp.id = COALESCE(p.proposerId, pr.proposerId)
     LEFT JOIN users ag ON ag.id = COALESCE(p.agentId, pr.agentId)
     ${where}
     ORDER BY r.receiptDate DESC, r.id DESC`,
    params
  );

  let totalAmount = d(0);
  const formatted = rows.map((r) => {
    const amt = money(r.amount);
    totalAmount = totalAmount.plus(amt);
    return {
      id: r.id,
      receiptNumber: r.receiptNumber,
      receiptDate: r.receiptDate,
      receiptType: r.receiptType,
      policyNumber: r.policyNumber,
      proposerName: r.proposerName,
      planName: r.planName,
      agentName: r.agentName,
      paymentMethod: r.paymentMethod,
      amount: amt,
    };
  });

  return {
    columns: [
      { key: 'receiptNumber', label: 'Receipt #', type: 'text' },
      { key: 'receiptDate', label: 'Date', type: 'date' },
      { key: 'receiptType', label: 'Type', type: 'text' },
      { key: 'policyNumber', label: 'Policy / Proposal', type: 'text' },
      { key: 'proposerName', label: 'Proposer', type: 'text' },
      { key: 'planName', label: 'Plan', type: 'text' },
      { key: 'paymentMethod', label: 'Method', type: 'text' },
      { key: 'amount', label: 'Amount', type: 'money' },
    ],
    rows: formatted,
    totals: {
      count: formatted.length,
      amount: money(totalAmount),
    },
  };
}

/**
 * Shared report & dashboard query for policy status transitions to LAPSED
 * or revived from LAPSED back to IN_FORCE.
 */
export async function queryLapsedRevivedReport(conn, { user, businessDate, from, to, planId, agentId }) {
  const defaults = getMonthBounds(businessDate.slice(0, 7));
  const effFrom = from || (!to ? defaults.from : null);
  const effTo = to || (!from ? defaults.to : null);

  const scope = scopeService.policyScope(user, 'p');
  const conditions = [
    scope.clause,
    `(h.toStatus = 'LAPSED' OR (h.fromStatus = 'LAPSED' AND h.toStatus = 'IN_FORCE'))`,
  ];
  const params = [...scope.params];

  if (effFrom) {
    conditions.push('h.businessDate >= ?');
    params.push(effFrom);
  }
  if (effTo) {
    conditions.push('h.businessDate <= ?');
    params.push(effTo);
  }

  appendPlanAgentFilter(conditions, params, user, 'p.planId', 'p.agentId', { planId, agentId });

  const [rows] = await conn.query(
    `SELECT h.id, h.policyId, p.policyNumber, prp.fullName AS proposerName, pl.name AS planName,
            COALESCE(ag.fullName, 'Direct') AS agentName, h.fromStatus, h.toStatus, h.businessDate, h.reason
     FROM policyStatusHistory h
     JOIN policies p ON p.id = h.policyId
     JOIN plans pl ON pl.id = p.planId
     JOIN proposers prp ON prp.id = p.proposerId
     LEFT JOIN users ag ON ag.id = p.agentId
     WHERE ${conditions.join(' AND ')}
     ORDER BY h.businessDate DESC, h.id DESC`,
    params
  );

  let lapsedCount = 0;
  let revivedCount = 0;
  for (const r of rows) {
    if (r.toStatus === 'LAPSED') lapsedCount += 1;
    if (r.fromStatus === 'LAPSED' && r.toStatus === 'IN_FORCE') revivedCount += 1;
  }

  return {
    columns: [
      { key: 'policyNumber', label: 'Policy #', type: 'text' },
      { key: 'proposerName', label: 'Proposer', type: 'text' },
      { key: 'planName', label: 'Plan', type: 'text' },
      { key: 'agentName', label: 'Agent', type: 'text' },
      { key: 'fromStatus', label: 'From', type: 'text' },
      { key: 'toStatus', label: 'To', type: 'text' },
      { key: 'businessDate', label: 'Effective Date', type: 'date' },
      { key: 'reason', label: 'Reason', type: 'text' },
    ],
    rows,
    totals: {
      count: rows.length,
      lapsedCount,
      revivedCount,
    },
  };
}

/**
 * Shared report & dashboard query for policy loans with accrued interest
 * calculated up to `businessDate`.
 */
export async function queryLoanLedgerReport(conn, { user, businessDate, from, to, planId, agentId }) {
  const scope = scopeService.policyScope(user, 'p');
  const conditions = [scope.clause];
  const params = [...scope.params];

  if (from && to) {
    conditions.push(`((l.disbursedDate BETWEEN ? AND ?) OR (l.status = 'APPROVED' AND l.disbursedDate <= ?))`);
    params.push(from, to, to);
  } else if (from) {
    conditions.push(`(l.disbursedDate >= ? OR l.status = 'APPROVED')`);
    params.push(from);
  } else if (to) {
    conditions.push(`(l.disbursedDate IS NULL OR l.disbursedDate <= ?)`);
    params.push(to);
  }

  appendPlanAgentFilter(conditions, params, user, 'p.planId', 'p.agentId', { planId, agentId });

  const [rows] = await conn.query(
    `SELECT l.*, p.policyNumber, pl.name AS planName, prp.fullName AS proposerName
     FROM loans l
     JOIN policies p ON p.id = l.policyId
     JOIN plans pl ON pl.id = p.planId
     JOIN proposers prp ON prp.id = p.proposerId
     WHERE ${conditions.join(' AND ')}
     ORDER BY l.id DESC`,
    params
  );

  let sumPrincipal = d(0);
  let sumInterest = d(0);
  let sumTotal = d(0);

  const formatted = rows.map((r) => {
    let pOut = 0;
    let iOut = 0;
    let tOut = 0;
    if (r.status === 'APPROVED') {
      const accrued = accrue(
        {
          principalOutstanding: Number(r.principalOutstanding),
          interestOutstanding: Number(r.interestOutstanding),
          interestAccruedUpto: r.interestAccruedUpto || r.disbursedDate || businessDate,
        },
        businessDate
      );
      pOut = accrued.principalOutstanding;
      iOut = accrued.interestOutstanding;
      tOut = accrued.totalOutstanding;
    }
    sumPrincipal = sumPrincipal.plus(pOut);
    sumInterest = sumInterest.plus(iOut);
    sumTotal = sumTotal.plus(tOut);

    return {
      id: r.id,
      loanCode: formatCode('LN', r.id),
      policyNumber: r.policyNumber,
      proposerName: r.proposerName,
      planName: r.planName,
      status: r.status,
      disbursedDate: r.disbursedDate,
      principalApproved: r.principalApproved != null ? money(r.principalApproved) : money(r.principalRequested),
      principalOutstanding: pOut,
      interestOutstanding: iOut,
      totalOutstanding: tOut,
    };
  });

  return {
    columns: [
      { key: 'loanCode', label: 'Loan #', type: 'text' },
      { key: 'policyNumber', label: 'Policy #', type: 'text' },
      { key: 'proposerName', label: 'Proposer', type: 'text' },
      { key: 'planName', label: 'Plan', type: 'text' },
      { key: 'status', label: 'Status', type: 'text' },
      { key: 'disbursedDate', label: 'Disbursed Date', type: 'date' },
      { key: 'principalApproved', label: 'Approved', type: 'money' },
      { key: 'principalOutstanding', label: 'Principal Out.', type: 'money' },
      { key: 'interestOutstanding', label: 'Interest Out.', type: 'money' },
      { key: 'totalOutstanding', label: 'Total Out.', type: 'money' },
    ],
    rows: formatted,
    totals: {
      count: formatted.length,
      principalOutstanding: money(sumPrincipal),
      interestOutstanding: money(sumInterest),
      totalOutstanding: money(sumTotal),
    },
  };
}

export async function queryClaimsPaidReport(conn, { user, from, to, planId, agentId }) {
  const scope = scopeService.policyScope(user, 'p');
  const conditions = [scope.clause, `dc.status = 'APPROVED'`];
  const params = [...scope.params];

  if (from) {
    conditions.push('COALESCE(pay.payoutDate, dc.dateOfDeath) >= ?');
    params.push(from);
  }
  if (to) {
    conditions.push('COALESCE(pay.payoutDate, dc.dateOfDeath) <= ?');
    params.push(to);
  }

  appendPlanAgentFilter(conditions, params, user, 'p.planId', 'p.agentId', { planId, agentId });

  const [rows] = await conn.query(
    `SELECT dc.id, dc.claimNumber, p.policyNumber, prp.fullName AS proposerName,
            dc.dateOfDeath, COALESCE(pay.payoutDate, dc.dateOfDeath) AS payoutDate,
            dc.stateAtDeath, dc.grossAmount, dc.loanDeducted, dc.netPayable
     FROM deathClaims dc
     JOIN policies p ON p.id = dc.policyId
     JOIN proposers prp ON prp.id = p.proposerId
     LEFT JOIN (
       SELECT referenceId, MAX(businessDate) AS payoutDate
       FROM payouts
       WHERE payoutType = 'DEATH'
       GROUP BY referenceId
     ) pay ON pay.referenceId = dc.id
     WHERE ${conditions.join(' AND ')}
     ORDER BY dc.id DESC`,
    params
  );

  let sumGross = d(0);
  let sumLoan = d(0);
  let sumNet = d(0);

  const formatted = rows.map((r) => {
    const gross = money(r.grossAmount);
    const loan = money(r.loanDeducted);
    const net = money(r.netPayable);
    sumGross = sumGross.plus(gross);
    sumLoan = sumLoan.plus(loan);
    sumNet = sumNet.plus(net);
    return {
      ...r,
      grossAmount: gross,
      loanDeducted: loan,
      netPayable: net,
    };
  });

  return {
    columns: [
      { key: 'claimNumber', label: 'Claim #', type: 'text' },
      { key: 'policyNumber', label: 'Policy #', type: 'text' },
      { key: 'proposerName', label: 'Insured', type: 'text' },
      { key: 'dateOfDeath', label: 'Date of Death', type: 'date' },
      { key: 'payoutDate', label: 'Payout Date', type: 'date' },
      { key: 'stateAtDeath', label: 'State at Death', type: 'text' },
      { key: 'grossAmount', label: 'Gross', type: 'money' },
      { key: 'loanDeducted', label: 'Loan Deducted', type: 'money' },
      { key: 'netPayable', label: 'Net Paid', type: 'money' },
    ],
    rows: formatted,
    totals: {
      count: formatted.length,
      grossAmount: money(sumGross),
      loanDeducted: money(sumLoan),
      netPayable: money(sumNet),
    },
  };
}

export const reportService = {
  async generate(type, filters, user) {
    const businessDate = await settingsService.getBusinessDate(pool);
    const params = {
      user,
      businessDate,
      from: filters.from || null,
      to: filters.to || null,
      planId: filters.planId || null,
      agentId: filters.agentId || null,
    };

    switch (type) {
      case 'premiumDue':
        return queryPremiumDueReport(pool, params);
      case 'collection':
        return queryCollectionReport(pool, params);
      case 'lapsedRevived':
        return queryLapsedRevivedReport(pool, params);
      case 'loanLedger':
        return queryLoanLedgerReport(pool, params);
      case 'claimsPaid':
        return queryClaimsPaidReport(pool, params);
      default:
        throw new AppError(400, 'VALIDATION_ERROR', 'Unsupported report type.', {
          type: `Report type must be one of: ${REPORT_TYPES.join(', ')}.`,
        });
    }
  },

  async exportCsv(type, filters, user) {
    const data = await this.generate(type, filters, user);
    return {
      filename: `${type}-report.csv`,
      csv: toCsv(data),
    };
  },
};
