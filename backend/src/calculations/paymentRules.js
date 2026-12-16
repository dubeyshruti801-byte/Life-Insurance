// BR-07. Owner: Member 2. `unpaid` must be sorted oldest first: [{ id, dueDate, amount }]
import { d, addMonths } from './money.js';
export function allocatePayment(amount, unpaid, onDate) {
  const limit = addMonths(onDate, 12);
  let left = d(amount);
  const ids = [];
  for (const i of unpaid) {
    if (left.lte(0)) break;
    if (i.dueDate > limit) return { ok: false, error: 'Advance payment is allowed up to 12 months only' };
    if (left.lt(i.amount)) return { ok: false, error: 'Payment must equal one or more whole instalments' };
    left = left.minus(i.amount);
    ids.push(i.id);
  }
  if (!ids.length || !left.eq(0)) return { ok: false, error: 'Payment must equal one or more whole instalments' };
  return { ok: true, installmentIds: ids };
}
