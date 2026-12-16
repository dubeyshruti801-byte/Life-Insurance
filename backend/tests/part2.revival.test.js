import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

test('FR-15 revival endpoints require authentication', async () => {
  const quoteRes = await request(app).get('/api/v1/revivals/quote/1');
  assert.equal(quoteRes.status, 401);

  const listRes = await request(app).get('/api/v1/revivals');
  assert.equal(listRes.status, 401);

  const decRes = await request(app).patch('/api/v1/revivals/1/decision').send({ decision: 'APPROVED' });
  assert.equal(decRes.status, 401);
});
