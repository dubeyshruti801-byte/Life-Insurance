import { pool, withTransaction } from '../config/db.js';
import { fullYearsPaid, graceDaysFor, isBeyondGrace, statusAfterGrace } from '../calculations/statusRules.js';
import { paidUpValue } from '../calculations/benefitCalculation.js';
import { settingsService } from '../services/settingsService.js';
import { statusService } from '../services/statusService.js';

export async function runLapseJob(userId = null) {
  const businessDate = await settingsService.getBusinessDate();

  const [candidates] = await pool.query(
    `SELECT p.id, p.sumAssured, p.termYears, p.paymentMode,
            pl.planType, pl.bonusRatePer1000, pl.graceDays, pl.graceDaysMonthly,
            MIN(i.dueDate) AS oldestDueDate
     FROM policies p
     JOIN plans pl ON pl.id = p.planId
     JOIN installments i ON i.policyId = p.id AND i.status = 'DUE'
     WHERE p.status = 'IN_FORCE'
     GROUP BY p.id, p.sumAssured, p.termYears, p.paymentMode, pl.planType, pl.bonusRatePer1000, pl.graceDays, pl.graceDaysMonthly`
  );

  let lapsed = 0;
  let paidUp = 0;

  for (const row of candidates) {
    const grace = graceDaysFor(row, row.paymentMode);
    if (!isBeyondGrace(row.oldestDueDate, businessDate, grace)) {
      continue;
    }

    await withTransaction(async (conn) => {
      const [locked] = await conn.query('SELECT id, status FROM policies WHERE id = ? FOR UPDATE', [row.id]);
      if (!locked.length || locked[0].status !== 'IN_FORCE') return;

      const [[paidRow]] = await conn.query(
        `SELECT COUNT(*) AS paidCount FROM installments WHERE policyId = ? AND status = 'PAID'`,
        [row.id]
      );
      const paidCount = Number(paidRow.paidCount || 0);
      const toStatus = statusAfterGrace(paidCount, row.paymentMode);

      if (toStatus === 'PAID_UP') {
        const yearsPaid = fullYearsPaid(paidCount, row.paymentMode);
        const pu = paidUpValue({
          planType: row.planType,
          sumAssured: Number(row.sumAssured),
          bonusRatePer1000: Number(row.bonusRatePer1000),
          termYears: Number(row.termYears),
          yearsPaid,
        });
        await conn.query('UPDATE policies SET paidUpSumAssured = ? WHERE id = ?', [pu.paidUpSumAssured, row.id]);
        await statusService.changeStatus(
          conn,
          row.id,
          'PAID_UP',
          `Unpaid beyond grace (${yearsPaid} full years paid — converted to PAID_UP)`,
          userId
        );
        paidUp += 1;
      } else {
        await statusService.changeStatus(
          conn,
          row.id,
          'LAPSED',
          `Unpaid beyond ${grace}-day grace period (oldest due ${row.oldestDueDate})`,
          userId
        );
        lapsed += 1;
      }
    });
  }

  return { lapsed, paidUp };
}
