import test, { afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { z } from 'zod';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { hashToken } from '../src/middleware/authMiddleware.js';
import { validate } from '../src/middleware/validateMiddleware.js';
import { signJwt } from '../src/utils/jwt.js';
import { runForeclosureJob } from '../src/jobs/foreclosureJob.js';
import { escapeCsvCell } from '../src/services/reportService.js';
import { computePolicySurrenderSnapshot } from '../src/services/surrenderService.js';

/**
 * Stateful in-memory MySQL query router for deterministic Part 3 integration tests
 * (exercises Express 5 routing, Zod validation, authMiddleware, roleMiddleware,
 * scopeService, statusService, auditService, and Member 3 services + foreclosureJob).
 */
function createStatefulDb(seedOverride = {}) {
  const state = {
    businessDate: '2026-12-16',
    users: [
      { id: 1, fullName: 'System Admin', email: 'admin@demo.in', mobile: '9000000001', role: 'ADMIN', isActive: 1 },
      { id: 2, fullName: 'Branch Cashier', email: 'cashier@demo.in', mobile: '9000000003', role: 'CASHIER', isActive: 1 },
      { id: 3, fullName: 'Claims Officer', email: 'claims@demo.in', mobile: '9000000004', role: 'CLAIMS_OFFICER', isActive: 1 },
      { id: 4, fullName: 'Aarav Sharma', email: 'agent1@demo.in', mobile: '9000000005', role: 'AGENT', isActive: 1 },
      { id: 5, fullName: 'Priya Nair', email: 'agent2@demo.in', mobile: '9000000006', role: 'AGENT', isActive: 1 },
      { id: 6, fullName: 'Rohan Verma', email: 'customer1@demo.in', mobile: '9876543210', role: 'CUSTOMER', isActive: 1 },
      { id: 7, fullName: 'Sneha Kulkarni', email: 'customer2@demo.in', mobile: '9876543211', role: 'CUSTOMER', isActive: 1 },
    ],
    plans: [
      { id: 1, code: 'ENDOW-01', name: 'Secure Endowment', planType: 'ENDOWMENT', bonusRatePer1000: 45, graceDays: 30, graceDaysMonthly: 15 },
      { id: 2, code: 'TERM-01', name: 'Shield Term', planType: 'TERM', bonusRatePer1000: 0, graceDays: 30, graceDaysMonthly: 15 },
    ],
    proposers: [
      { id: 1, userId: 6, agentId: 4, fullName: 'Rohan Verma' },
      { id: 2, userId: 7, agentId: 5, fullName: 'Sneha Kulkarni' },
    ],
    proposals: [
      { id: 1, proposalNumber: 'PR000001', proposerId: 1, planId: 1, agentId: 4 },
      { id: 2, proposalNumber: 'PR000002', proposerId: 2, planId: 2, agentId: 5 },
    ],
    policies: [
      // Policy 1: AC-8 Endowment, 5 full years paid, 4300/yr => GSV=5160, SSV=137812.50, MaxLoan=110250
      {
        id: 1,
        policyNumber: 'LI000001',
        proposalId: 1,
        proposerId: 1,
        planId: 1,
        agentId: 4,
        sumAssured: 1000000,
        termYears: 20,
        paymentMode: 'YEARLY',
        annualPremium: 4300,
        installmentPremium: 4300,
        commencementDate: '2026-12-01',
        maturityDate: '2041-12-01',
        status: 'IN_FORCE',
        paidUpSumAssured: null,
      },
      // Policy 2: Belongs to Customer 2 & Agent 2, Term Plan (for scope + G6 tests)
      {
        id: 2,
        policyNumber: 'LI000002',
        proposalId: 2,
        proposerId: 2,
        planId: 2,
        agentId: 5,
        sumAssured: 1000000,
        termYears: 20,
        paymentMode: 'YEARLY',
        annualPremium: 5000,
        installmentPremium: 5000,
        commencementDate: '2022-01-01',
        maturityDate: '2042-01-01',
        status: 'IN_FORCE',
        paidUpSumAssured: null,
      },
      // Policy 3: Customer 1 Paid-Up policy (for Gap G5 foreclosure exclusion test)
      {
        id: 3,
        policyNumber: 'LI000003',
        proposalId: 1,
        proposerId: 1,
        planId: 1,
        agentId: 4,
        sumAssured: 1000000,
        termYears: 20,
        paymentMode: 'YEARLY',
        annualPremium: 4300,
        installmentPremium: 4300,
        commencementDate: '2021-01-01',
        maturityDate: '2041-01-01',
        status: 'PAID_UP',
        paidUpSumAssured: 250000,
      },
    ],
    installments: [
      // Policy 1: 5 PAID yearly installments + 1 DUE overdue
      { id: 1, policyId: 1, installmentNumber: 1, dueDate: '2021-12-01', amount: 4300, status: 'PAID' },
      { id: 2, policyId: 1, installmentNumber: 2, dueDate: '2022-12-01', amount: 4300, status: 'PAID' },
      { id: 3, policyId: 1, installmentNumber: 3, dueDate: '2023-12-01', amount: 4300, status: 'PAID' },
      { id: 4, policyId: 1, installmentNumber: 4, dueDate: '2024-12-01', amount: 4300, status: 'PAID' },
      { id: 5, policyId: 1, installmentNumber: 5, dueDate: '2025-12-01', amount: 4300, status: 'PAID' },
      { id: 6, policyId: 1, installmentNumber: 6, dueDate: '2026-12-10', amount: 4300, status: 'DUE' },
      // Policy 2: 4 PAID, 1 overdue
      { id: 7, policyId: 2, installmentNumber: 1, dueDate: '2022-01-01', amount: 5000, status: 'PAID' },
      { id: 8, policyId: 2, installmentNumber: 2, dueDate: '2023-01-01', amount: 5000, status: 'PAID' },
      { id: 9, policyId: 2, installmentNumber: 3, dueDate: '2024-01-01', amount: 5000, status: 'PAID' },
      { id: 10, policyId: 2, installmentNumber: 4, dueDate: '2025-01-01', amount: 5000, status: 'PAID' },
      { id: 11, policyId: 2, installmentNumber: 5, dueDate: '2026-12-05', amount: 5000, status: 'DUE' },
      // Policy 3: 5 PAID (Paid-Up policy)
      { id: 12, policyId: 3, installmentNumber: 1, dueDate: '2021-01-01', amount: 4300, status: 'PAID' },
      { id: 13, policyId: 3, installmentNumber: 2, dueDate: '2022-01-01', amount: 4300, status: 'PAID' },
      { id: 14, policyId: 3, installmentNumber: 3, dueDate: '2023-01-01', amount: 4300, status: 'PAID' },
      { id: 15, policyId: 3, installmentNumber: 4, dueDate: '2024-01-01', amount: 4300, status: 'PAID' },
      { id: 16, policyId: 3, installmentNumber: 5, dueDate: '2025-01-01', amount: 4300, status: 'PAID' },
    ],
    receipts: [
      { id: 1, receiptNumber: 'RC000001', proposalId: 1, policyId: 1, receiptType: 'FIRST_PREMIUM', amount: 4300, paymentMethod: 'UPI', receiptDate: '2026-12-01' },
      { id: 2, receiptNumber: 'RC000002', proposalId: 1, policyId: 1, receiptType: 'RENEWAL', amount: 4300, paymentMethod: 'CASH', receiptDate: '2026-12-08' },
      { id: 3, receiptNumber: 'RC000003', proposalId: 1, policyId: 1, receiptType: 'REVERSAL', amount: -4300, paymentMethod: 'CASH', receiptDate: '2026-12-09' },
      { id: 4, receiptNumber: 'RC000004', proposalId: 2, policyId: 2, receiptType: 'RENEWAL', amount: 5000, paymentMethod: 'NET_BANKING', receiptDate: '2026-12-10' },
    ],
    policyStatusHistory: [
      { id: 1, policyId: 1, fromStatus: 'NEW', toStatus: 'IN_FORCE', reason: 'Policy issued', changedBy: 1, businessDate: '2026-12-01', changedAt: '2026-12-01T10:00:00Z' },
      { id: 2, policyId: 2, fromStatus: 'IN_FORCE', toStatus: 'LAPSED', reason: 'Grace expired', changedBy: 1, businessDate: '2026-12-11', changedAt: '2026-12-11T00:00:00Z' },
    ],
    loans: [],
    loanTransactions: [],
    surrenderRequests: [],
    deathClaims: [
      { id: 1, claimNumber: 'CL000001', policyId: 2, dateOfDeath: '2026-12-12', stateAtDeath: 'IN_FORCE', grossAmount: 1000000, loanDeducted: 0, netPayable: 1000000, status: 'REGISTERED' },
    ],
    payouts: [],
    auditLogs: [],
    ...seedOverride,
  };

  let nextIds = {
    loan: 10,
    loanTxn: 10,
    surrender: 10,
    payout: 10,
    history: 10,
    audit: 10,
  };

  function userForTokenHash(hash) {
    for (const u of state.users) {
      if (hashToken(`tok-${u.role.toLowerCase()}-${u.id}`) === hash) {
        return { sessionId: u.id, userId: u.id, idleSeconds: 10, ...u };
      }
    }
    return null;
  }

  function applyPolicyScopeSql(sql, params, idxRef) {
    if (sql.includes('.agentId = ?') && !sql.includes('COALESCE')) {
      const agentId = params[idxRef.i++];
      return { filter: (p) => p.agentId === Number(agentId) };
    }
    if (sql.includes('prp_scope.userId = ?')) {
      const userId = params[idxRef.i++];
      return {
        filter: (p) => state.proposers.some((prp) => prp.id === p.proposerId && prp.userId === Number(userId)),
      };
    }
    if (sql.includes('1=0')) return { filter: () => false };
    return { filter: () => true };
  }

  async function executeQuery(rawSql, params = []) {
    const sql = rawSql.replace(/\s+/g, ' ').trim();

    if (sql.startsWith('SELECT s.id AS sessionId')) {
      const u = userForTokenHash(params[0]);
      return [u ? [u] : []];
    }
    if (sql.startsWith('SELECT id, fullName, email, mobile, role, isActive FROM users WHERE id = ?')) {
      const u = state.users.find((x) => x.id === Number(params[0]));
      return [u ? [u] : []];
    }
    if (sql.startsWith('UPDATE sessions SET lastActivityAt')) {
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT settingValue FROM settings WHERE settingKey')) {
      if (params[0] === 'businessDate') {
        return [[{ settingValue: JSON.stringify(state.businessDate) }]];
      }
      return [[]];
    }
    if (sql.startsWith('INSERT INTO auditLogs')) {
      state.auditLogs.push({
        id: nextIds.audit++,
        userId: params[0],
        action: params[1],
        entityType: params[2],
        entityId: params[3],
        details: JSON.parse(params[4]),
      });
      return [{ insertId: nextIds.audit }];
    }

    // policyStatusHistory insert/select (timeline + statusService + lapsedRevived)
    if (sql.startsWith('SELECT id, status FROM policies WHERE id = ? FOR UPDATE')) {
      const p = state.policies.find((x) => x.id === Number(params[0]));
      return [p ? [{ id: p.id, status: p.status }] : []];
    }
    if (sql.startsWith('UPDATE policies SET status = ? WHERE id = ?')) {
      const p = state.policies.find((x) => x.id === Number(params[1]));
      if (p) p.status = params[0];
      return [{ affectedRows: p ? 1 : 0 }];
    }
    if (sql.startsWith('INSERT INTO policyStatusHistory')) {
      const row = {
        id: nextIds.history++,
        policyId: params[0],
        fromStatus: params[1],
        toStatus: params[2],
        reason: params[3],
        changedBy: params[4],
        businessDate: params[5],
        changedAt: `${params[5]}T12:00:00Z`,
      };
      state.policyStatusHistory.push(row);
      return [{ insertId: row.id }];
    }
    if (sql.startsWith('SELECT h.id, h.fromStatus, h.toStatus')) {
      const rows = state.policyStatusHistory
        .filter((h) => h.policyId === Number(params[0]))
        .map((h) => ({
          ...h,
          userName: state.users.find((u) => u.id === h.changedBy)?.fullName || 'System',
        }));
      return [rows];
    }

    // Installment summary in computePolicySurrenderSnapshot
    if (sql.includes('AS paidCount') && sql.includes('AS premiumsPaidExcludingFirstYear')) {
      const perYear = Number(params[0]);
      const policyId = Number(params[1]);
      const insts = state.installments.filter((i) => i.policyId === policyId && i.status === 'PAID');
      const paidCount = insts.length;
      const premiumsPaidExcludingFirstYear = insts
        .filter((i) => i.installmentNumber > perYear)
        .reduce((acc, i) => acc + Number(i.amount), 0);
      return [[{ paidCount, premiumsPaidExcludingFirstYear }]];
    }

    // Open approved loan on policy
    if (sql.startsWith("SELECT * FROM loans WHERE policyId = ? AND status = 'APPROVED'")) {
      const found = state.loans.filter((l) => l.policyId === Number(params[0]) && l.status === 'APPROVED');
      return [found.slice(-1)];
    }
    if (sql.startsWith("SELECT id, status FROM loans WHERE policyId = ? AND status IN ('REQUESTED', 'APPROVED')")) {
      const pid = Number(params[0]);
      const excludeId = params.length > 1 ? Number(params[1]) : null;
      const found = state.loans.filter(
        (l) => l.policyId === pid && ['REQUESTED', 'APPROVED'].includes(l.status) && l.id !== excludeId
      );
      return [found.slice(-1)];
    }

    // Open claims / open pending surrenders
    if (sql.startsWith("SELECT id FROM deathClaims WHERE policyId = ? AND status = 'REGISTERED'")) {
      return [state.deathClaims.filter((c) => c.policyId === Number(params[0]) && c.status === 'REGISTERED').slice(0, 1)];
    }
    if (sql.startsWith("SELECT id FROM surrenderRequests WHERE policyId = ? AND status = 'PENDING'")) {
      return [state.surrenderRequests.filter((s) => s.policyId === Number(params[0]) && s.status === 'PENDING').slice(0, 1)];
    }

    // Scoped policy single lookup (timeline, surrender, loan)
    if (sql.startsWith('SELECT p.id, p.policyNumber, p.status FROM policies p WHERE p.id = ?') ||
        sql.startsWith('SELECT p.*, pl.planType, pl.bonusRatePer1000')) {
      const idxRef = { i: 0 };
      const pid = Number(params[idxRef.i++]);
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const p = state.policies.find((x) => x.id === pid && filter(x));
      if (!p) return [[]];
      const pl = state.plans.find((x) => x.id === p.planId);
      const prp = state.proposers.find((x) => x.id === p.proposerId);
      return [[{ ...p, planType: pl.planType, bonusRatePer1000: pl.bonusRatePer1000, proposerName: prp.fullName }]];
    }

    // Surrender CRUD
    if (sql.startsWith('INSERT INTO surrenderRequests')) {
      const row = {
        id: nextIds.surrender++,
        policyId: params[0],
        requestDate: params[1],
        gsv: params[2],
        ssv: params[3],
        surrenderValue: params[4],
        loanDeducted: params[5],
        netPayable: params[6],
        status: 'PENDING',
        reason: params[7],
        requestedBy: params[8],
        decidedBy: null,
      };
      state.surrenderRequests.push(row);
      return [{ insertId: row.id }];
    }
    if (sql.startsWith('SELECT sr.*') && sql.includes('WHERE sr.id = ?')) {
      const sr = state.surrenderRequests.find((x) => x.id === Number(params[0]));
      if (!sr) return [[]];
      const p = state.policies.find((x) => x.id === sr.policyId);
      const pl = state.plans.find((x) => x.id === p.planId);
      const prp = state.proposers.find((x) => x.id === p.proposerId);
      return [[{ ...sr, policyNumber: p.policyNumber, policyStatus: p.status, planName: pl.name, proposerName: prp.fullName }]];
    }
    if (sql.startsWith('SELECT * FROM surrenderRequests WHERE id = ? FOR UPDATE')) {
      const sr = state.surrenderRequests.find((x) => x.id === Number(params[0]));
      return [sr ? [sr] : []];
    }
    if (sql.startsWith('UPDATE surrenderRequests SET status = \'REJECTED\'')) {
      const sr = state.surrenderRequests.find((x) => x.id === Number(params[2]));
      if (sr) Object.assign(sr, { status: 'REJECTED', reason: params[0], decidedBy: params[1] });
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('UPDATE surrenderRequests SET gsv = ?')) {
      const sr = state.surrenderRequests.find((x) => x.id === Number(params[7]));
      if (sr) {
        Object.assign(sr, {
          gsv: params[0],
          ssv: params[1],
          surrenderValue: params[2],
          loanDeducted: params[3],
          netPayable: params[4],
          status: 'APPROVED',
          reason: params[5],
          decidedBy: params[6],
        });
      }
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('FROM surrenderRequests sr JOIN policies p')) {
      const isCount = sql.startsWith('SELECT COUNT(*)');
      const idxRef = { i: 0 };
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      let rows = state.surrenderRequests.filter((sr) => filter(state.policies.find((p) => p.id === sr.policyId)));
      if (sql.includes('sr.policyId = ?')) {
        const pid = Number(params[idxRef.i++]);
        rows = rows.filter((r) => r.policyId === pid);
      }
      if (isCount) return [[{ total: rows.length }]];
      return [rows.map((sr) => {
        const p = state.policies.find((x) => x.id === sr.policyId);
        return { ...sr, policyNumber: p.policyNumber, policyStatus: p.status };
      })];
    }

    // Payouts
    if (sql.startsWith('INSERT INTO payouts')) {
      const row = {
        id: nextIds.payout++,
        policyId: params[0],
        payoutType: 'SURRENDER',
        referenceId: params[1],
        payeeName: params[2],
        sharePercent: 100,
        amount: params[3],
        businessDate: params[4],
        createdBy: params[5],
      };
      state.payouts.push(row);
      return [{ insertId: row.id }];
    }

    // Loans & Transactions
    if (sql.startsWith('INSERT INTO loans')) {
      const row = {
        id: nextIds.loan++,
        policyId: params[0],
        principalRequested: params[1],
        principalApproved: null,
        principalOutstanding: 0,
        interestOutstanding: 0,
        interestAccruedUpto: null,
        disbursedDate: null,
        status: 'REQUESTED',
        reason: null,
        requestedBy: params[2],
        decidedBy: null,
      };
      state.loans.push(row);
      return [{ insertId: row.id }];
    }
    if (sql.startsWith('SELECT * FROM loans WHERE id = ? FOR UPDATE')) {
      const l = state.loans.find((x) => x.id === Number(params[0]));
      return [l ? [l] : []];
    }
    if (sql.startsWith('SELECT l.* FROM loans l JOIN policies p ON p.id = l.policyId WHERE l.id = ?')) {
      const idxRef = { i: 0 };
      const id = Number(params[idxRef.i++]);
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const l = state.loans.find((x) => x.id === id);
      if (!l) return [[]];
      const p = state.policies.find((x) => x.id === l.policyId && filter(x));
      return [p ? [l] : []];
    }
    if (sql.startsWith('SELECT l.*, p.policyNumber') && sql.includes('WHERE l.id = ?')) {
      const idxRef = { i: 0 };
      const id = Number(params[idxRef.i++]);
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const l = state.loans.find((x) => x.id === id);
      if (!l) return [[]];
      const p = state.policies.find((x) => x.id === l.policyId && filter(x));
      if (!p) return [[]];
      const pl = state.plans.find((x) => x.id === p.planId);
      const prp = state.proposers.find((x) => x.id === p.proposerId);
      return [[{ ...l, policyNumber: p.policyNumber, policyStatus: p.status, planName: pl.name, proposerName: prp.fullName }]];
    }
    if (sql.startsWith('SELECT * FROM loanTransactions WHERE loanId = ?')) {
      return [state.loanTransactions.filter((t) => t.loanId === Number(params[0])).slice().reverse()];
    }
    if (sql.startsWith("UPDATE loans SET status = 'REJECTED', reason = 'Policy surrendered'")) {
      state.loans
        .filter((l) => l.policyId === Number(params[1]) && l.status === 'REQUESTED')
        .forEach((l) => Object.assign(l, { status: 'REJECTED', reason: 'Policy surrendered', decidedBy: params[0] }));
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith("UPDATE loans SET principalOutstanding = 0, interestOutstanding = 0, interestAccruedUpto = ?, status = 'CLOSED', reason = 'Recovered")) {
      const l = state.loans.find((x) => x.id === Number(params[1]));
      if (l) Object.assign(l, { principalOutstanding: 0, interestOutstanding: 0, interestAccruedUpto: params[0], status: 'CLOSED' });
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith("UPDATE loans SET principalApproved = ?, principalOutstanding = ?, interestOutstanding = 0.00")) {
      const l = state.loans.find((x) => x.id === Number(params[6]));
      if (l) {
        Object.assign(l, {
          principalApproved: params[0],
          principalOutstanding: params[1],
          interestOutstanding: 0,
          interestAccruedUpto: params[2],
          disbursedDate: params[3],
          status: 'APPROVED',
          reason: params[4],
          decidedBy: params[5],
        });
      }
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('UPDATE loans SET principalOutstanding = ?, interestOutstanding = ?, interestAccruedUpto = ?, status = ? WHERE id = ?')) {
      const l = state.loans.find((x) => x.id === Number(params[4]));
      if (l) {
        Object.assign(l, {
          principalOutstanding: params[0],
          interestOutstanding: params[1],
          interestAccruedUpto: params[2],
          status: params[3],
        });
      }
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith("UPDATE loans SET principalOutstanding = 0.00, interestOutstanding = 0.00, interestAccruedUpto = ?, status = 'FORECLOSED'")) {
      const l = state.loans.find((x) => x.id === Number(params[1]));
      if (l) Object.assign(l, { principalOutstanding: 0, interestOutstanding: 0, interestAccruedUpto: params[0], status: 'FORECLOSED' });
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith("UPDATE loans SET status = 'REJECTED', reason = ?")) {
      const l = state.loans.find((x) => x.id === Number(params[2]));
      if (l) Object.assign(l, { status: 'REJECTED', reason: params[0], decidedBy: params[1] });
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('INSERT INTO loanTransactions')) {
      const row = {
        id: nextIds.loanTxn++,
        loanId: params[0],
        type: sql.includes("'DISBURSEMENT'") ? 'DISBURSEMENT' : sql.includes("'RECOVERY'") ? 'RECOVERY' : 'REPAYMENT',
        amount: params[1],
        principalPart: params[2],
        interestPart: params[3],
        paymentMethod: sql.includes("'DISBURSEMENT'") ? 'NET_BANKING' : sql.includes("'SURRENDER_OFFSET'") ? 'SURRENDER_OFFSET' : sql.includes("'FORECLOSURE'") ? 'FORECLOSURE' : params[4],
        referenceNumber: sql.includes("'DISBURSEMENT'") || sql.includes("'SURRENDER_OFFSET'") || sql.includes("'FORECLOSURE'") ? params[4] : params[5],
        txnDate: sql.includes("'DISBURSEMENT'") || sql.includes("'SURRENDER_OFFSET'") || sql.includes("'FORECLOSURE'") ? params[5] : params[6],
        createdBy: params[params.length - 1],
      };
      state.loanTransactions.push(row);
      return [{ insertId: row.id }];
    }

    // Foreclosure job candidate list & locked query
    if (sql.startsWith("SELECT l.id FROM loans l JOIN policies p ON p.id = l.policyId WHERE l.status = 'APPROVED' AND p.status = 'IN_FORCE'")) {
      const matching = state.loans
        .filter((l) => l.status === 'APPROVED' && state.policies.find((p) => p.id === l.policyId)?.status === 'IN_FORCE')
        .map((l) => ({ id: l.id }));
      return [matching];
    }
    if (sql.startsWith('SELECT l.*, p.sumAssured, p.termYears, p.paymentMode, p.status AS policyStatus')) {
      const l = state.loans.find((x) => x.id === Number(params[0]));
      if (!l || l.status !== 'APPROVED') return [[]];
      const p = state.policies.find((x) => x.id === l.policyId);
      if (!p || p.status !== 'IN_FORCE') return [[]];
      const pl = state.plans.find((x) => x.id === p.planId);
      return [[{ ...l, sumAssured: p.sumAssured, termYears: p.termYears, paymentMode: p.paymentMode, policyStatus: p.status, planType: pl.planType, bonusRatePer1000: pl.bonusRatePer1000 }]];
    }

    // Loans list
    if (sql.includes('FROM loans l JOIN policies p') && !sql.includes('l.id = ?')) {
      const isCount = sql.startsWith('SELECT COUNT(*)');
      const idxRef = { i: 0 };
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      let rows = state.loans.filter((l) => {
        const p = state.policies.find((x) => x.id === l.policyId);
        return p && filter(p);
      });
      if (isCount) return [[{ total: rows.length }]];
      return [rows.map((l) => {
        const p = state.policies.find((x) => x.id === l.policyId);
        const pl = state.plans.find((x) => x.id === p.planId);
        const prp = state.proposers.find((x) => x.id === p.proposerId);
        return { ...l, policyNumber: p.policyNumber, policyStatus: p.status, planName: pl.name, proposerName: prp.fullName };
      })];
    }

    // Dashboard & Report shared queries
    if (sql.startsWith('SELECT COUNT(*) AS cnt FROM policies p')) {
      const idxRef = { i: 0 };
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const from = params[idxRef.i++];
      const to = params[idxRef.i++];
      const cnt = state.policies.filter((p) => filter(p) && p.commencementDate >= from && p.commencementDate <= to).length;
      return [[{ cnt }]];
    }
    if (sql.startsWith('SELECT COUNT(*) AS cnt FROM deathClaims dc')) {
      const idxRef = { i: 0 };
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const cnt = state.deathClaims.filter((c) => {
        const p = state.policies.find((x) => x.id === c.policyId);
        return c.status === 'REGISTERED' && p && filter(p);
      }).length;
      return [[{ cnt }]];
    }
    if (sql.startsWith('SELECT i.id, i.policyId, i.installmentNumber, i.dueDate, i.amount')) {
      const idxRef = { i: 0 };
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const dueBefore = sql.includes('i.dueDate < ?') ? params[idxRef.i++] : null;
      const rows = state.installments
        .filter((i) => {
          const p = state.policies.find((x) => x.id === i.policyId);
          return i.status === 'DUE' && p?.status === 'IN_FORCE' && filter(p) && (!dueBefore || i.dueDate < dueBefore);
        })
        .map((i) => {
          const p = state.policies.find((x) => x.id === i.policyId);
          const pl = state.plans.find((x) => x.id === p.planId);
          const prp = state.proposers.find((x) => x.id === p.proposerId);
          const ag = state.users.find((u) => u.id === p.agentId);
          return { ...i, policyNumber: p.policyNumber, paymentMode: p.paymentMode, planName: pl.name, graceDays: pl.graceDays, graceDaysMonthly: pl.graceDaysMonthly, proposerName: prp.fullName, agentName: ag?.fullName || 'Direct' };
        });
      return [rows];
    }
    if (sql.startsWith('SELECT r.id, r.receiptNumber, r.receiptDate, r.receiptType')) {
      let idx = 0;
      const agentScope = sql.includes('COALESCE(p.agentId, pr.agentId) = ?') ? Number(params[idx++]) : null;
      const from = sql.includes('r.receiptDate >= ?') ? params[idx++] : null;
      const to = sql.includes('r.receiptDate <= ?') ? params[idx++] : null;
      const rows = state.receipts
        .filter((r) => {
          const p = state.policies.find((x) => x.id === r.policyId);
          const pr = state.proposals.find((x) => x.id === (r.proposalId || p?.proposalId));
          const agentId = p?.agentId ?? pr?.agentId;
          return (!agentScope || agentId === agentScope) && (!from || r.receiptDate >= from) && (!to || r.receiptDate <= to);
        })
        .map((r) => {
          const p = state.policies.find((x) => x.id === r.policyId);
          const pr = state.proposals.find((x) => x.id === (r.proposalId || p?.proposalId));
          const pl = state.plans.find((x) => x.id === (p?.planId ?? pr?.planId));
          const prp = state.proposers.find((x) => x.id === (p?.proposerId ?? pr?.proposerId));
          const ag = state.users.find((u) => u.id === (p?.agentId ?? pr?.agentId));
          return { ...r, policyNumber: p?.policyNumber || pr?.proposalNumber, proposerName: prp.fullName, planName: pl.name, agentName: ag?.fullName || 'Direct' };
        });
      return [rows];
    }
    if (sql.startsWith('SELECT h.id, h.policyId, p.policyNumber')) {
      const idxRef = { i: 0 };
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const from = sql.includes('h.businessDate >= ?') ? params[idxRef.i++] : null;
      const to = sql.includes('h.businessDate <= ?') ? params[idxRef.i++] : null;
      const rows = state.policyStatusHistory
        .filter((h) => {
          const p = state.policies.find((x) => x.id === h.policyId);
          const isMove = h.toStatus === 'LAPSED' || (h.fromStatus === 'LAPSED' && h.toStatus === 'IN_FORCE');
          return isMove && p && filter(p) && (!from || h.businessDate >= from) && (!to || h.businessDate <= to);
        })
        .map((h) => {
          const p = state.policies.find((x) => x.id === h.policyId);
          const pl = state.plans.find((x) => x.id === p.planId);
          const prp = state.proposers.find((x) => x.id === p.proposerId);
          const ag = state.users.find((u) => u.id === p.agentId);
          return { ...h, policyNumber: p.policyNumber, proposerName: prp.fullName, planName: pl.name, agentName: ag?.fullName || 'Direct' };
        });
      return [rows];
    }
    if (sql.startsWith('SELECT dc.id, dc.claimNumber, p.policyNumber')) {
      const idxRef = { i: 0 };
      const { filter } = applyPolicyScopeSql(sql, params, idxRef);
      const rows = state.deathClaims
        .filter((c) => {
          const p = state.policies.find((x) => x.id === c.policyId);
          return c.status === 'APPROVED' && p && filter(p);
        })
        .map((c) => {
          const p = state.policies.find((x) => x.id === c.policyId);
          const prp = state.proposers.find((x) => x.id === p.proposerId);
          return { ...c, policyNumber: p.policyNumber, proposerName: prp.fullName, payoutDate: c.dateOfDeath };
        });
      return [rows];
    }

    throw new Error(`Unhandled SQL in test mock: ${sql}`);
  }

  return {
    state,
    query: executeQuery,
    async getConnection() {
      return {
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
        query: executeQuery,
      };
    },
  };
}

let mockDb;

beforeEach(() => {
  mockDb = createStatefulDb();
  mock.method(pool, 'query', mockDb.query);
  mock.method(pool, 'getConnection', mockDb.getConnection);
});

afterEach(() => {
  mock.restoreAll();
});

test('FR-16 timeline returns history and enforces 404 scoping (FR-24)', async () => {
  const res = await request(app)
    .get('/api/v1/timeline/1')
    .set('Authorization', 'Bearer tok-customer-6');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.items.length, 1);
  assert.equal(res.body.data.items[0].toStatus, 'IN_FORCE');
  assert.equal(res.body.data.items[0].userName, 'System Admin');

  // Agent 1 cannot inspect Agent 2 policy
  const forbidden = await request(app)
    .get('/api/v1/timeline/2')
    .set('Authorization', 'Bearer tok-agent-4');
  assert.equal(forbidden.status, 404);
});

test('AC-8 & FR-18 surrender value, Term plan refusal (G6), and CLAIMS_OFFICER approval closes loan', async () => {
  // Active loan of 50000 disbursed 10 days ago on policy 1
  mockDb.state.loans.push({
    id: 1,
    policyId: 1,
    principalRequested: 50000,
    principalApproved: 50000,
    principalOutstanding: 50000,
    interestOutstanding: 0,
    interestAccruedUpto: '2026-12-06',
    disbursedDate: '2026-12-06',
    status: 'APPROVED',
    requestedBy: 6,
    decidedBy: 3,
  });

  // Preview on endowment policy 1 => 137812.50 - accrued loan (50000 + 136.99 = 50136.99)
  const valRes = await request(app)
    .get('/api/v1/surrenders/value/1')
    .set('Authorization', 'Bearer tok-customer-6');
  assert.equal(valRes.status, 200);
  assert.equal(valRes.body.data.gsv, 5160);
  assert.equal(valRes.body.data.ssv, 137812.5);
  assert.equal(valRes.body.data.surrenderValue, 137812.5);
  assert.equal(valRes.body.data.loanOutstanding, 50136.99);
  assert.equal(valRes.body.data.netPayable, 87675.51);

  // Term policy (Policy 2) returns ineligible and 422 on POST
  const termPreview = await request(app)
    .get('/api/v1/surrenders/value/2')
    .set('Authorization', 'Bearer tok-customer-7');
  assert.equal(termPreview.body.data.ok, false);
  assert.match(termPreview.body.data.error, /Term plans/i);

  const termPost = await request(app)
    .post('/api/v1/surrenders')
    .set('Authorization', 'Bearer tok-customer-7')
    .send({ policyId: 2 });
  assert.equal(termPost.status, 422);

  // Customer 1 requests surrender -> Cashier blocked from approving (403) -> Claims Officer approves
  const createRes = await request(app)
    .post('/api/v1/surrenders')
    .set('Authorization', 'Bearer tok-customer-6')
    .send({ policyId: 1 });
  assert.equal(createRes.status, 201);
  const reqId = createRes.body.data.id;

  const dupRes = await request(app)
    .post('/api/v1/surrenders')
    .set('Authorization', 'Bearer tok-customer-6')
    .send({ policyId: 1 });
  assert.equal(dupRes.status, 409);

  const cashierTry = await request(app)
    .patch(`/api/v1/surrenders/${reqId}/decision`)
    .set('Authorization', 'Bearer tok-cashier-2')
    .send({ decision: 'APPROVED' });
  assert.equal(cashierTry.status, 403);

  const coApprove = await request(app)
    .patch(`/api/v1/surrenders/${reqId}/decision`)
    .set('Authorization', 'Bearer tok-claims_officer-3')
    .send({ decision: 'APPROVED', reason: null });
  assert.equal(coApprove.status, 200);
  assert.equal(coApprove.body.data.status, 'APPROVED');
  assert.equal(mockDb.state.policies[0].status, 'SURRENDERED');
  assert.equal(mockDb.state.loans[0].status, 'CLOSED');
  assert.equal(mockDb.state.payouts.length, 1);
  assert.equal(mockDb.state.payouts[0].payoutType, 'SURRENDER');
  assert.equal(mockDb.state.payouts[0].amount, 87675.51);
});

test('AC-8, AC-10 & FR-19 loan eligibility (max 110250), Cashier 403, interest-first repay & payoff', async () => {
  const elig = await request(app)
    .get('/api/v1/loans/eligibility/1')
    .set('Authorization', 'Bearer tok-customer-6');
  assert.equal(elig.status, 200);
  assert.equal(elig.body.data.eligible, true);
  assert.equal(elig.body.data.surrenderValue, 137812.5);
  assert.equal(elig.body.data.maxLoan, 110250);

  // Exceeding maxLoan is refused with 422
  const overReq = await request(app)
    .post('/api/v1/loans')
    .set('Authorization', 'Bearer tok-customer-6')
    .send({ policyId: 1, amount: 110500 });
  assert.equal(overReq.status, 422);

  // Request 50000
  const reqLoan = await request(app)
    .post('/api/v1/loans')
    .set('Authorization', 'Bearer tok-customer-6')
    .send({ policyId: 1, amount: 50000 });
  assert.equal(reqLoan.status, 201);
  const loanId = reqLoan.body.data.id;

  // AC-10: Cashier refused on loan approval (403)
  const cashierDecision = await request(app)
    .patch(`/api/v1/loans/${loanId}/decision`)
    .set('Authorization', 'Bearer tok-cashier-2')
    .send({ decision: 'APPROVED' });
  assert.equal(cashierDecision.status, 403);

  // Claims officer approves (including explicit null reason as sent by web UI)
  const approveRes = await request(app)
    .patch(`/api/v1/loans/${loanId}/decision`)
    .set('Authorization', 'Bearer tok-claims_officer-3')
    .send({ decision: 'APPROVED', approvedAmount: 50000, reason: null });
  assert.equal(approveRes.status, 200);
  assert.equal(approveRes.body.data.status, 'APPROVED');
  assert.equal(approveRes.body.data.transactions.length, 1);
  assert.equal(approveRes.body.data.transactions[0].type, 'DISBURSEMENT');

  // Advance business date 365 days => interest = 5000.00
  mockDb.state.businessDate = '2027-12-16';
  const detail = await request(app)
    .get(`/api/v1/loans/${loanId}`)
    .set('Authorization', 'Bearer tok-customer-6');
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.interestOutstanding, 5000);
  assert.equal(detail.body.data.totalOutstanding, 55000);

  // Customer cash repayment refused (422); UPI partial 10000 allocates 5000 interest + 5000 principal
  const cashTry = await request(app)
    .post(`/api/v1/loans/${loanId}/repayments`)
    .set('Authorization', 'Bearer tok-customer-6')
    .send({ amount: 10000, paymentMethod: 'CASH', referenceNumber: null });
  assert.equal(cashTry.status, 422);

  const partial = await request(app)
    .post(`/api/v1/loans/${loanId}/repayments`)
    .set('Authorization', 'Bearer tok-customer-6')
    .send({ amount: 10000, paymentMethod: 'UPI', referenceNumber: 'UPI12345' });
  assert.equal(partial.status, 200);
  assert.equal(partial.body.data.interestOutstanding, 0);
  assert.equal(partial.body.data.principalOutstanding, 45000);
  assert.equal(partial.body.data.status, 'APPROVED');

  // Cashier CASH repayment with referenceNumber: null succeeds cleanly
  const cashierCash = await request(app)
    .post(`/api/v1/loans/${loanId}/repayments`)
    .set('Authorization', 'Bearer tok-cashier-2')
    .send({ amount: 5000, paymentMethod: 'CASH', referenceNumber: null });
  assert.equal(cashierCash.status, 200);
  assert.equal(cashierCash.body.data.principalOutstanding, 40000);

  // Pay off remaining 40000 -> CLOSED
  const fullPay = await request(app)
    .post(`/api/v1/loans/${loanId}/repayments`)
    .set('Authorization', 'Bearer tok-customer-6')
    .send({ amount: 40000, paymentMethod: 'NET_BANKING', referenceNumber: 'NEFT999' });
  assert.equal(fullPay.status, 200);
  assert.equal(fullPay.body.data.status, 'CLOSED');
  assert.equal(fullPay.body.data.totalOutstanding, 0);
});

test('runForeclosureJob forecloses IN_FORCE loan at surrender threshold, skips PAID_UP (Gap G5), and is idempotent', async () => {
  mockDb.state.loans.push(
    {
      id: 101,
      policyId: 1, // IN_FORCE, SV = 137812.50
      principalRequested: 110000,
      principalApproved: 110000,
      principalOutstanding: 110000,
      interestOutstanding: 28000, // 138000 >= 137812.50 => should foreclose
      interestAccruedUpto: '2026-12-16',
      disbursedDate: '2024-01-01',
      status: 'APPROVED',
      requestedBy: 6,
      decidedBy: 3,
    },
    {
      id: 102,
      policyId: 3, // PAID_UP (G5: never foreclosed)
      principalRequested: 110000,
      principalApproved: 110000,
      principalOutstanding: 110000,
      interestOutstanding: 40000,
      interestAccruedUpto: '2026-12-16',
      disbursedDate: '2024-01-01',
      status: 'APPROVED',
      requestedBy: 6,
      decidedBy: 3,
    }
  );

  const firstRun = await runForeclosureJob(1);
  assert.equal(firstRun.foreclosed, 1);
  assert.equal(mockDb.state.policies[0].status, 'FORECLOSED');
  assert.equal(mockDb.state.loans[0].status, 'FORECLOSED');
  assert.equal(mockDb.state.policies[2].status, 'PAID_UP');
  assert.equal(mockDb.state.loans[1].status, 'APPROVED');

  const secondRun = await runForeclosureJob(1);
  assert.equal(secondRun.foreclosed, 0);
});

test('NFR-3 dashboard equals shared report totals and CSV escapes = + - @', async () => {
  mockDb.state.loans.push({
    id: 201,
    policyId: 1,
    principalRequested: 50000,
    principalApproved: 50000,
    principalOutstanding: 50000,
    interestOutstanding: 0,
    interestAccruedUpto: '2026-12-06',
    disbursedDate: '2026-12-06',
    status: 'APPROVED',
    requestedBy: 6,
    decidedBy: 3,
  });

  // Inject potentially dangerous CSV cell into proposer name to verify formula escaping
  mockDb.state.proposers[0].fullName = '=CMD()';

  const dash = await request(app)
    .get('/api/v1/dashboard?month=2026-12')
    .set('Authorization', 'Bearer tok-admin-1');
  assert.equal(dash.status, 200);

  const coll = await request(app)
    .get('/api/v1/reports/collection?from=2026-12-01&to=2026-12-31')
    .set('Authorization', 'Bearer tok-admin-1');
  const due = await request(app)
    .get('/api/v1/reports/premiumDue')
    .set('Authorization', 'Bearer tok-admin-1');
  const lapsed = await request(app)
    .get('/api/v1/reports/lapsedRevived?from=2026-12-01&to=2026-12-31')
    .set('Authorization', 'Bearer tok-admin-1');
  const loanLedger = await request(app)
    .get('/api/v1/reports/loanLedger')
    .set('Authorization', 'Bearer tok-admin-1');

  assert.equal(dash.body.data.premiumCollected, coll.body.data.totals.amount); // 4300 + 4300 - 4300 + 5000 = 9300
  assert.equal(dash.body.data.premiumCollected, 9300);
  assert.equal(dash.body.data.installmentsOverdue, due.body.data.totals.count); // 2
  assert.equal(dash.body.data.policiesLapsed, lapsed.body.data.totals.lapsedCount); // 1
  assert.equal(dash.body.data.loanOutstanding, loanLedger.body.data.totals.totalOutstanding); // 50136.99

  // Agent summary scoping (403 on staff /dashboard, scoped /dashboard/summary)
  const agentStaffTry = await request(app)
    .get('/api/v1/dashboard')
    .set('Authorization', 'Bearer tok-agent-4');
  assert.equal(agentStaffTry.status, 403);

  const agentSummary = await request(app)
    .get('/api/v1/dashboard/summary?month=2026-12')
    .set('Authorization', 'Bearer tok-agent-4');
  assert.equal(agentSummary.status, 200);
  assert.equal(agentSummary.body.data.premiumCollected, 4300); // Agent 1 only, minus reversal
  assert.equal(agentSummary.body.data.policiesLapsed, 0);

  // CSV formula escaping
  const csvRes = await request(app)
    .get('/api/v1/reports/collection/export?from=2026-12-01&to=2026-12-31')
    .set('Authorization', 'Bearer tok-admin-1');
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.headers['content-type'], /text\/csv/);
  assert.match(csvRes.text, /'=CMD\(\)/);
  assert.match(csvRes.text, /'-4300/);

  assert.equal(escapeCsvCell('+100'), "'+100");
  assert.equal(escapeCsvCell('@SUM(A1)'), "'@SUM(A1)");

  // Empty query strings should pass Express 5 controller validation cleanly
  const emptyListParams = await request(app)
    .get('/api/v1/loans?status=&policyId=')
    .set('Authorization', 'Bearer tok-customer-6');
  assert.equal(emptyListParams.status, 200);

  const emptySurrenderList = await request(app)
    .get('/api/v1/surrenders?status=&policyId=')
    .set('Authorization', 'Bearer tok-customer-6');
  assert.equal(emptySurrenderList.status, 200);

  // claimsPaid report
  mockDb.state.deathClaims.push({
    id: 2,
    claimNumber: 'CL000002',
    policyId: 1,
    dateOfDeath: '2026-12-14',
    stateAtDeath: 'IN_FORCE',
    grossAmount: 1225000,
    loanDeducted: 50000,
    netPayable: 1175000,
    status: 'APPROVED',
  });
  const claimsPaid = await request(app)
    .get('/api/v1/reports/claimsPaid?from=&to=')
    .set('Authorization', 'Bearer tok-claims_officer-3');
  assert.equal(claimsPaid.status, 200);
  assert.equal(claimsPaid.body.data.totals.netPayable, 1175000);

  // Unsupported report type -> 400 VALIDATION_ERROR
  const badType = await request(app)
    .get('/api/v1/reports/unknownType')
    .set('Authorization', 'Bearer tok-admin-1');
  assert.equal(badType.status, 400);
});

test('CR-01 multi-origin CORS allows localhost web/Flutter origins and blocks untrusted origins', async () => {
  const webRes = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'http://localhost:3000');
  assert.equal(webRes.status, 200);
  assert.equal(webRes.headers['access-control-allow-origin'], 'http://localhost:3000');
  assert.equal(webRes.headers['access-control-allow-credentials'], 'true');

  const flutterRes = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'http://localhost:5050');
  assert.equal(flutterRes.status, 200);
  assert.equal(flutterRes.headers['access-control-allow-origin'], 'http://localhost:5050');
  assert.equal(flutterRes.headers['access-control-allow-credentials'], 'true');

  const untrustedRes = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'https://untrusted.example.com');
  assert.equal(untrustedRes.status, 200);
  assert.equal(untrustedRes.headers['access-control-allow-origin'], undefined);
});

test('CR-04 JWT checks live isActive, validate query preserves Express 5 getter, and nullable agentId + DECIMAL strings normalize', async () => {
  // 1. JWT path enforces users.isActive & role updates
  const activeJwt = signJwt({ sub: 6, role: 'CUSTOMER', email: 'customer1@demo.in' }, env.jwtSecret, 600);
  const activeRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${activeJwt}`);
  assert.equal(activeRes.status, 200);
  assert.equal(activeRes.body.data.user.id, 6);

  mockDb.state.users.find((u) => u.id === 6).isActive = 0;
  const disabledRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${activeJwt}`);
  assert.equal(disabledRes.status, 401);
  assert.equal(disabledRes.body.error.code, 'ACCOUNT_DISABLED');

  // 2. Express 5 read-only req.query does not crash validate(schema, 'query')
  const qSchema = z.object({ page: z.coerce.number().int().positive().default(1) });
  const reqMock = Object.create(null, {
    query: { get: () => ({ page: '3' }), configurable: false, enumerable: true },
  });
  let nextErr = null;
  validate(qSchema, 'query')(reqMock, {}, (err) => {
    nextErr = err || null;
  });
  assert.equal(nextErr, null);
  assert.equal(reqMock.validatedQuery.page, 3);

  // 3. Direct Underwriter policy (agentId: null) stays included in collection/due reports & loan numbers are normalized
  mockDb.state.policies.push({
    id: 99,
    policyNumber: 'LI000099',
    proposalId: 99,
    proposerId: 1,
    planId: 1,
    agentId: null,
    sumAssured: 500000,
    termYears: 10,
    paymentMode: 'YEARLY',
    annualPremium: 2250,
    installmentPremium: 2250,
    status: 'IN_FORCE',
    commencementDate: '2026-12-01',
  });
  mockDb.state.proposals.push({ id: 99, proposalNumber: 'PR000099', proposerId: 1, planId: 1, agentId: null });
  mockDb.state.receipts.push({
    id: 99,
    receiptNumber: 'RC000099',
    policyId: 99,
    proposalId: 99,
    receiptType: 'FIRST_PREMIUM',
    paymentMethod: 'UPI',
    receiptDate: '2026-12-05',
    amount: 2250,
  });
  const colReport = await request(app)
    .get('/api/v1/reports/collection?from=2026-12-01&to=2026-12-31')
    .set('Authorization', 'Bearer tok-admin-1');
  assert.equal(colReport.status, 200);
  const directRow = colReport.body.data.rows.find((r) => r.receiptNumber === 'RC000099');
  assert.ok(directRow);
  assert.equal(directRow.agentName, 'Direct');

  // Loan DECIMAL strings returned as numbers even when status != APPROVED
  mockDb.state.loans.push({
    id: 50,
    policyId: 1,
    principalRequested: '25000.00',
    principalApproved: '20000.00',
    principalOutstanding: '0.00',
    interestOutstanding: '0.00',
    status: 'CLOSED',
  });
  const loanList = await request(app)
    .get('/api/v1/loans')
    .set('Authorization', 'Bearer tok-claims_officer-3');
  assert.equal(loanList.status, 200);
  const closedLoan = loanList.body.data.items.find((l) => l.id === 50);
  assert.strictEqual(closedLoan.principalRequested, 25000);
  assert.strictEqual(closedLoan.principalApproved, 20000);
});

test('CR-05 computePolicySurrenderSnapshot normalizes DECIMAL loan strings & nullable interestAccruedUpto', async () => {
  mockDb.state.loans.push({
    id: 51,
    policyId: 1,
    principalRequested: '10000.00',
    principalApproved: '10000.00',
    principalOutstanding: '10000.00',
    interestOutstanding: '50.00',
    interestAccruedUpto: null,
    disbursedDate: '2026-12-06',
    status: 'APPROVED',
  });
  const policyRow = {
    id: 1,
    planType: 'ENDOWMENT',
    bonusRatePer1000: 45,
    sumAssured: 1000000,
    termYears: 20,
    paymentMode: 'YEARLY',
    status: 'IN_FORCE',
  };
  const snap = await computePolicySurrenderSnapshot(pool, policyRow, '2026-12-16');
  assert.strictEqual(typeof snap.accruedLoan.principalOutstanding, 'number');
  assert.strictEqual(snap.accruedLoan.principalOutstanding, 10000);
  assert.ok(snap.loanOutstanding > 10050);
  assert.strictEqual(typeof snap.netPayable, 'number');
});

test('CR-06 dev CORS permits private Wi-Fi LAN origins and rejects untrusted public origins', async () => {
  for (const lanOrigin of ['http://10.225.172.49:5050', 'http://192.168.1.42:8080', 'http://172.16.0.5:3000']) {
    const res = await request(app).get('/api/v1/health').set('Origin', lanOrigin);
    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], lanOrigin);
  }
  const blocked = await request(app).get('/api/v1/health').set('Origin', 'https://attacker.example.com');
  assert.equal(blocked.headers['access-control-allow-origin'], undefined);
});
