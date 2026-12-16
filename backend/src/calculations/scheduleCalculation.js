// BR-06 / FR-09. Owner: Member 1.
import { addMonths, PER_YEAR } from './money.js';
export function buildSchedule({ commencementDate, termYears, paymentMode, installmentPremium }) {
  const perYear = PER_YEAR[paymentMode];
  return Array.from({ length: termYears * perYear }, (_, i) => ({
    installmentNumber: i + 1,
    dueDate: addMonths(commencementDate, (i * 12) / perYear),
    amount: installmentPremium,
  }));
}
export const maturityDate = (commencementDate, termYears) => addMonths(commencementDate, termYears * 12);
