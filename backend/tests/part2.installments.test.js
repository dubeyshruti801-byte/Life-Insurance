import test from 'node:test';
import assert from 'node:assert/strict';
import { computeOverdueInfo } from '../src/services/installmentService.js';

test('FR-11 computeOverdueInfo returns NONE for paid or future due dates', () => {
  assert.deepEqual(
    computeOverdueInfo({ status: 'PAID', dueDate: '2026-01-01', paymentMode: 'YEARLY', graceDays: 30, graceDaysMonthly: 15 }, '2026-06-01'),
    { daysOverdue: 0, lapseRisk: 'NONE' }
  );
  assert.deepEqual(
    computeOverdueInfo({ status: 'DUE', dueDate: '2026-06-15', paymentMode: 'YEARLY', graceDays: 30, graceDaysMonthly: 15 }, '2026-06-01'),
    { daysOverdue: 0, lapseRisk: 'NONE' }
  );
});

test('FR-11 computeOverdueInfo distinguishes IN_GRACE vs PAST_GRACE by mode', () => {
  // Yearly: 30 days grace
  assert.deepEqual(
    computeOverdueInfo({ status: 'DUE', dueDate: '2026-05-01', paymentMode: 'YEARLY', graceDays: 30, graceDaysMonthly: 15 }, '2026-05-20'),
    { daysOverdue: 19, lapseRisk: 'IN_GRACE' }
  );
  assert.deepEqual(
    computeOverdueInfo({ status: 'DUE', dueDate: '2026-05-01', paymentMode: 'YEARLY', graceDays: 30, graceDaysMonthly: 15 }, '2026-06-01'),
    { daysOverdue: 31, lapseRisk: 'PAST_GRACE' }
  );
  // Monthly: 15 days grace
  assert.deepEqual(
    computeOverdueInfo({ status: 'DUE', dueDate: '2026-05-01', paymentMode: 'MONTHLY', graceDays: 30, graceDaysMonthly: 15 }, '2026-05-17'),
    { daysOverdue: 16, lapseRisk: 'PAST_GRACE' }
  );
});
