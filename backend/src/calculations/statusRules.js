// BR-08 and BRD section 3.2. Owner: Member 2.
import { addDays, PER_YEAR } from './money.js';
export const ALLOWED_MOVES = {
  IN_FORCE: ['LAPSED', 'PAID_UP', 'SURRENDERED', 'FORECLOSED', 'MATURED', 'DEATHCLAIMED'],
  LAPSED: ['IN_FORCE', 'DEATHCLAIMED'],
  PAID_UP: ['SURRENDERED', 'DEATHCLAIMED'],
  SURRENDERED: [], FORECLOSED: [], MATURED: [], DEATHCLAIMED: [],
};
export const canMove = (from, to) => Boolean(ALLOWED_MOVES[from]?.includes(to));
export const fullYearsPaid = (paidCount, paymentMode) => Math.floor(paidCount / PER_YEAR[paymentMode]);
export const graceDaysFor = (plan, paymentMode) => (paymentMode === 'MONTHLY' ? plan.graceDaysMonthly : plan.graceDays);
export const isBeyondGrace = (dueDate, onDate, graceDays) => onDate > addDays(dueDate, graceDays);
export const statusAfterGrace = (paidCount, paymentMode) => (fullYearsPaid(paidCount, paymentMode) >= 3 ? 'PAID_UP' : 'LAPSED');
