import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

test('FR-12/13 receipt endpoints require authentication', async () => {
  const listRes = await request(app).get('/api/v1/receipts');
  assert.equal(listRes.status, 401);

  const createRes = await request(app).post('/api/v1/receipts').send({});
  assert.equal(createRes.status, 401);

  const revRes = await request(app).post('/api/v1/receipts/1/reverse').send({ reason: 'Cheque bounce' });
  assert.equal(revRes.status, 401);
});
