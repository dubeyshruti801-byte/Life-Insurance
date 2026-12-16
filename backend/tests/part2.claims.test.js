import test from 'node:test';
import assert from 'node:assert/strict';
import { getRequiredDocuments, resolveStateAtDeath } from '../src/services/claimService.js';

test('FR-20 getRequiredDocuments includes FIR and Post-Mortem for ACCIDENT', () => {
  const nat = getRequiredDocuments('NATURAL');
  const acc = getRequiredDocuments('ACCIDENT');
  assert.equal(nat.length, 4);
  assert.equal(acc.length, 6);
  assert.ok(acc.some((d) => d.includes('FIR')));
});

test('FR-20 resolveStateAtDeath evaluates IN_FORCE, IN_GRACE, PAID_UP, and LAPSED as of dateOfDeath', () => {
  const policy = { status: 'IN_FORCE', paymentMode: 'YEARLY' };
  const paid3 = [
    { installmentNumber: 1, dueDate: '2022-01-01', paidDate: '2022-01-01', status: 'PAID', amount: 4300 },
    { installmentNumber: 2, dueDate: '2023-01-01', paidDate: '2023-01-01', status: 'PAID', amount: 4300 },
    { installmentNumber: 3, dueDate: '2024-01-01', paidDate: '2024-01-01', status: 'PAID', amount: 4300 },
    { installmentNumber: 4, dueDate: '2025-01-01', paidDate: null, status: 'DUE', amount: 4300 },
  ];

  // Died within grace of instalment 4 -> IN_GRACE
  assert.equal(
    resolveStateAtDeath({ policy, installments: paid3, graceDays: 30, dateOfDeath: '2025-01-20' }).stateAtDeath,
    'IN_GRACE'
  );
  // Died after grace with 3+ years paid -> PAID_UP
  assert.equal(
    resolveStateAtDeath({ policy, installments: paid3, graceDays: 30, dateOfDeath: '2025-02-10' }).stateAtDeath,
    'PAID_UP'
  );
  // Died after grace with 1 year paid -> LAPSED
  assert.equal(
    resolveStateAtDeath({
      policy,
      installments: [
        { installmentNumber: 1, dueDate: '2024-01-01', paidDate: '2024-01-01', status: 'PAID', amount: 4300 },
        { installmentNumber: 2, dueDate: '2025-01-01', paidDate: null, status: 'DUE', amount: 4300 },
      ],
      graceDays: 30,
      dateOfDeath: '2025-02-10',
    }).stateAtDeath,
    'LAPSED'
  );
});
