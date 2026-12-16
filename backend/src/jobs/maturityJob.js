import { pool, withTransaction } from '../config/db.js';
import { accrue } from '../calculations/loanCalculation.js';
import { money, d } from '../calculations/money.js';
import { settingsService } from '../services/settingsService.js';
import { statusService } from '../services/statusService.js';
import { maturityService } from '../services/maturityService.js';
import { auditService } from '../services/auditService.js';

export async function runMaturityJob(userId = null) {
  const businessDate = await settingsService.getBusinessDate();

  const [candidates] = await pool.query(
    `SELECT p.*, pl.planType, pl.bonusRatePer1000, pl.graceDays, pl.graceDaysMonthly,
            prp.fullName AS proposerName
     FROM policies p
     JOIN plans pl ON pl.id = p.planId
     JOIN proposers prp ON prp.id = p.proposerId
     WHERE p.status = 'IN_FORCE' AND p.maturityDate <= ?`,
    [businessDate]
  );

  let matured = 0;

  for (const row of candidates) {
    await withTransaction(async (conn) => {
      const [locked] = await conn.query('SELECT id, status FROM policies WHERE id = ? FOR UPDATE', [row.id]);
      if (!locked.length || locked[0].status !== 'IN_FORCE') return;

      const mat = await maturityService.computeForPolicy(conn, row, businessDate);
      let loanDeducted = 0;

      const [loans] = await conn.query(
        `SELECT * FROM loans WHERE policyId = ? AND status = 'APPROVED' FOR UPDATE`,
        [row.id]
      );
      if (loans.length) {
        const loan = loans[0];
        const accrued = accrue(
          {
            principalOutstanding: Number(loan.principalOutstanding),
            interestOutstanding: Number(loan.interestOutstanding),
            interestAccruedUpto: loan.interestAccruedUpto || loan.disbursedDate,
          },
          businessDate
        );
        loanDeducted = Math.min(accrued.totalOutstanding, mat.total);
        const interestPart = Math.min(loanDeducted, accrued.interestOutstanding);
        const principalPart = money(d(loanDeducted).minus(interestPart));
        const remPrincipal = Math.max(0, money(d(accrued.principalOutstanding).minus(principalPart)));
        const remInterest = Math.max(0, money(d(accrued.interestOutstanding).minus(interestPart)));

        await conn.query(
          `UPDATE loans
           SET principalOutstanding = ?, interestOutstanding = ?, interestAccruedUpto = ?, status = 'CLOSED'
           WHERE id = ?`,
          [remPrincipal, remInterest, businessDate, loan.id]
        );
        await conn.query(
          `INSERT INTO loanTransactions (loanId, type, amount, principalPart, interestPart, paymentMethod, referenceNumber, txnDate, createdBy)
           VALUES (?, 'RECOVERY', ?, ?, ?, 'MATURITY_OFFSET', ?, ?, ?)`,
          [loan.id, loanDeducted, principalPart, interestPart, row.policyNumber, businessDate, userId]
        );
      }

      const netPayout = Math.max(0, money(d(mat.total).minus(loanDeducted)));
      await statusService.changeStatus(
        conn,
        row.id,
        'MATURED',
        `Policy reached maturity on ${row.maturityDate}`,
        userId
      );

      await conn.query(
        `INSERT INTO payouts (policyId, payoutType, payeeName, sharePercent, amount, businessDate, createdBy)
         VALUES (?, 'MATURITY', ?, 100.00, ?, ?, ?)`,
        [row.id, row.proposerName, netPayout, businessDate, userId]
      );

      await auditService.log(conn, userId, 'POLICY_MATURED', 'policy', row.id, {
        grossMaturity: mat.total,
        loanDeducted,
        netPayout,
        businessDate,
      });

      matured += 1;
    });
  }

  return { matured };
}
