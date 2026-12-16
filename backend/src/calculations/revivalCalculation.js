// BR-09. Owner: Member 2. `unpaid` sorted oldest first: [{ dueDate, amount }]
import { d, money, daysBetween, addMonths } from './money.js';
export function calculateRevival(unpaid, revivalDate) {
  const due = unpaid.filter((i) => i.dueDate <= revivalDate);
  if (!due.length) return { ok: false, error: 'Nothing is overdue' };
  if (revivalDate > addMonths(due[0].dueDate, 24)) return { ok: false, error: 'Revival period of 2 years is over' };
  let arrears = d(0), interest = d(0);
  for (const i of due) {
    arrears = arrears.plus(i.amount);
    interest = interest.plus(d(i.amount).mul(0.09).mul(daysBetween(i.dueDate, revivalDate)).div(365));
  }
  const daysElapsed = daysBetween(due[0].dueDate, revivalDate);
  return {
    ok: true, daysElapsed, healthDeclarationRequired: daysElapsed > 180,
    arrearsAmount: money(arrears), interestAmount: money(interest),
    totalAmount: money(d(money(arrears)).plus(money(interest))),
  };
}
