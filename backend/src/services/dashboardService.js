import { pool } from '../config/db.js';
import { settingsService } from './settingsService.js';
import {
  getMonthBounds,
  queryCollectionReport,
  queryLapsedRevivedReport,
  queryLoanLedgerReport,
  queryOpenClaimsCount,
  queryPoliciesIssuedCount,
  queryPremiumDueReport,
} from './reportService.js';

export const dashboardService = {
  /**
   * Computes all 6 FR-25 summary KPIs from the exact same shared report query
   * functions used by reportService (NFR-3: dashboard numbers always match reports).
   */
  async getDashboard(monthInput, user) {
    const businessDate = await settingsService.getBusinessDate(pool);
    const month = monthInput || businessDate.slice(0, 7);
    const { from, to } = getMonthBounds(month);

    const [
      policiesIssued,
      collectionReport,
      dueReport,
      lapsedReport,
      openClaims,
      loanReport,
    ] = await Promise.all([
      queryPoliciesIssuedCount(pool, { user, from, to }),
      queryCollectionReport(pool, { user, businessDate, from, to }),
      queryPremiumDueReport(pool, { user, businessDate }),
      queryLapsedRevivedReport(pool, { user, businessDate, from, to }),
      queryOpenClaimsCount(pool, { user }),
      queryLoanLedgerReport(pool, { user, businessDate }),
    ]);

    return {
      month,
      policiesIssued,
      premiumCollected: collectionReport.totals.amount,
      installmentsOverdue: dueReport.totals.count,
      policiesLapsed: lapsedReport.totals.lapsedCount,
      openClaims,
      loanOutstanding: loanReport.totals.totalOutstanding,
    };
  },
};
