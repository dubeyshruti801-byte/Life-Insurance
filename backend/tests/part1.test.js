import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { validateRatesNoOverlap } from '../src/services/planService.js';

test('Part 1 validateRatesNoOverlap catches overlapping and inverted bands', () => {
  assert.equal(
    validateRatesNoOverlap([
      { minAge: 18, maxAge: 25, ratePer1000: 4.0 },
      { minAge: 26, maxAge: 35, ratePer1000: 4.5 },
    ]),
    null
  );
  assert.ok(
    validateRatesNoOverlap([
      { minAge: 18, maxAge: 26, ratePer1000: 4.0 },
      { minAge: 26, maxAge: 35, ratePer1000: 4.5 },
    ])
  );
  assert.ok(validateRatesNoOverlap([{ minAge: 30, maxAge: 25, ratePer1000: 4.5 }]));
});

test('Part 1 public accessRequests validates input (400)', async () => {
  const res = await request(app).post('/api/v1/accessRequests').send({
    fullName: 'Test',
    email: 'bad-email',
    mobile: '123',
    requestedRole: 'AGENT',
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
});

test('Part 1 protected routes require auth (401)', async () => {
  for (const path of ['/api/v1/users', '/api/v1/plans', '/api/v1/proposals', '/api/v1/policies', '/api/v1/system/businessDate']) {
    const res = await request(app).get(path);
    assert.equal(res.status, 401, `Expected 401 for ${path}`);
  }
});
