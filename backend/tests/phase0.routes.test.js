import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

test('GET /api/v1/health returns 200', async () => {
  const res = await request(app).get('/api/v1/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.status, 'ok');
});

test('Public stubs return 501', async () => {
  const plans = await request(app).get('/api/v1/plans/public');
  assert.equal(plans.status, 501);

  const quotes = await request(app).post('/api/v1/quotes/public').send({});
  assert.equal(quotes.status, 501);
});

test('Protected routes require authentication (401)', async () => {
  for (const path of ['/api/v1/policies', '/api/v1/proposals', '/api/v1/installments', '/api/v1/claims', '/api/v1/loans', '/api/v1/dashboard']) {
    const res = await request(app).get(path);
    assert.equal(res.status, 401, `Expected 401 for ${path}, got ${res.status}`);
  }
});

test('POST /api/v1/auth/login validates body (400)', async () => {
  const res = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email', password: '' });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
});

test('Unknown route returns 404', async () => {
  const res = await request(app).get('/api/v1/nonexistent');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});
