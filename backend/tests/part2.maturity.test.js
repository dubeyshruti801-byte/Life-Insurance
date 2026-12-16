import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMaturityYears } from '../src/services/maturityService.js';

test('FR-17 evaluateMaturityYears counts only years paid within grace and zeroes terminal bonus if ever lapsed', () => {
  const policy = {
    planType: 'ENDOWMENT',
    sumAssured: 1000000,
    bonusRatePer1000: 45,
    termYears: 3,
    paymentMode: 'YEARLY',
    graceDays: 30,
    graceDaysMonthly: 15,
  };
  const installments = [
    { installmentNumber: 1, dueDate: '2023-01-01', paidDate: '2023-01-10', status: 'PAID' },
    { installmentNumber: 2, dueDate: '2024-01-01', paidDate: '2024-02-15', status: 'PAID' }, // late (>30d)
    { installmentNumber: 3, dueDate: '2025-01-01', paidDate: '2025-01-20', status: 'PAID' },
  ];

  const res = evaluateMaturityYears({
    policy,
    installments,
    everLapsed: true,
    asOnDate: '2026-01-01',
  });

  assert.equal(res.yearsOnTime, 2);
  assert.equal(res.totalBonus, 90000);
  assert.equal(res.terminalBonus, 0);
  assert.equal(res.total, 1090000);
});

test('FR-17 TERM plan returns 0 maturity value', () => {
  const res = evaluateMaturityYears({
    policy: {
      planType: 'TERM',
      sumAssured: 1000000,
      bonusRatePer1000: 0,
      termYears: 2,
      paymentMode: 'YEARLY',
      graceDays: 30,
      graceDaysMonthly: 15,
    },
    installments: [
      { installmentNumber: 1, dueDate: '2024-01-01', paidDate: '2024-01-01', status: 'PAID' },
      { installmentNumber: 2, dueDate: '2025-01-01', paidDate: '2025-01-01', status: 'PAID' },
    ],
    everLapsed: false,
    asOnDate: '2026-01-01',
  });

  assert.equal(res.total, 0);
});
