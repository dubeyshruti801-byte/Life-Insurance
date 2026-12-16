import { pool, withTransaction } from '../config/db.js';
import { accrue, shouldForeclose } from '../calculations/loanCalculation.js';
import { formatCode } from '../utils/response.js';
import { auditService } from '../services/auditService.js';
import { settingsService } from '../services/settingsService.js';
import { statusService } from '../services/statusService.js';
import { computePolicySurrenderSnapshot } from '../services/surrenderService.js';

/**
 * Daily foreclosure batch (Gap G5, BR-13):
 * Only IN_FORCE policies with APPROVED loans whose principal + accrued interest
 * reaches or exceeds current surrender value are foreclosed.
 */
export async function runForeclosureJob(userId = null) {
  const businessDate = await settingsService.getBusinessDate(pool);
  const [candidates] = await pool.query(
    `SELECT l.id
     FROM loans l
     JOIN policies p ON p.id = l.policyId
     WHERE l.status = 'APPROVED' AND p.status = 'IN_FORCE'
     ORDER BY l.id ASC`
  );

  let foreclosed = 0;

  for (const row of candidates) {
    const didForeclose = await withTransaction(async (conn) => {
      const [loanRows] = await conn.query(
        `SELECT l.*, p.sumAssured, p.termYears, p.paymentMode, p.status AS policyStatus,
                pl.planType, pl.bonusRatePer1000
         FROM loans l
         JOIN policies p ON p.id = l.policyId
         JOIN plans pl ON pl.id = p.planId
         WHERE l.id = ? AND l.status = 'APPROVED' AND p.status = 'IN_FORCE'
         FOR UPDATE`,
        [row.id]
      );

      if (!loanRows.length) {
        return false;
      }

      const loan = loanRows[0];
      const accrued = accrue(
        {
          principalOutstanding: Number(loan.principalOutstanding),
          interestOutstanding: Number(loan.interestOutstanding),
          interestAccruedUpto: loan.interestAccruedUpto || loan.disbursedDate || businessDate,
        },
        businessDate
      );

      const snap = await computePolicySurrenderSnapshot(
        conn,
        {
          id: loan.policyId,
          planType: loan.planType,
          bonusRatePer1000: loan.bonusRatePer1000,
          sumAssured: loan.sumAssured,
          termYears: loan.termYears,
          paymentMode: loan.paymentMode,
          status: loan.policyStatus,
        },
        businessDate
      );

      if (!snap.sv.ok || !shouldForeclose(accrued.totalOutstanding, snap.sv.surrenderValue)) {
        return false;
      }

      await conn.query(
        `INSERT INTO loanTransactions
           (loanId, type, amount, principalPart, interestPart, paymentMethod, referenceNumber, txnDate, createdBy)
         VALUES (?, 'RECOVERY', ?, ?, ?, 'FORECLOSURE', ?, ?, ?)`,
        [
          loan.id,
          accrued.totalOutstanding,
          accrued.principalOutstanding,
          accrued.interestOutstanding,
          formatCode('FC', loan.id),
          businessDate,
          userId,
        ]
      );

      await conn.query(
        `UPDATE loans
         SET principalOutstanding = 0.00, interestOutstanding = 0.00, interestAccruedUpto = ?,
             status = 'FORECLOSED', reason = 'Loan balance reached surrender value'
         WHERE id = ?`,
        [businessDate, loan.id]
      );

      await statusService.changeStatus(
        conn,
        loan.policyId,
        'FORECLOSED',
        'Loan balance with accrued interest reached surrender value',
        userId
      );

      await auditService.log(conn, userId, 'LOAN_FORECLOSED', 'loan', loan.id, {
        policyId: loan.policyId,
        totalOutstanding: accrued.totalOutstanding,
        surrenderValue: snap.sv.surrenderValue,
        businessDate,
      });

      return true;
    });

    if (didForeclose) {
      foreclosed += 1;
    }
  }

  return { foreclosed };
}
