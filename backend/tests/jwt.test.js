import test from 'node:test';
import assert from 'node:assert/strict';
import { signJwt, verifyJwt } from '../src/utils/jwt.js';

const SECRET = 'test-secret-key';

test('JWT signs and verifies valid HS256 token', () => {
  const token = signJwt({ sub: 42, role: 'CUSTOMER', email: 'c@demo.in' }, SECRET, 600);
  assert.equal(token.split('.').length, 3);
  const payload = verifyJwt(token, SECRET);
  assert.equal(payload.sub, 42);
  assert.equal(payload.role, 'CUSTOMER');
});

test('JWT rejects tampered signature or wrong secret', () => {
  const token = signJwt({ sub: 1, role: 'ADMIN' }, SECRET, 600);
  assert.equal(verifyJwt(token, 'wrong-secret'), null);

  const parts = token.split('.');
  parts[1] = Buffer.from(JSON.stringify({ sub: 1, role: 'ADMIN', exp: 9999999999 })).toString('base64url');
  assert.equal(verifyJwt(parts.join('.'), SECRET), null);
});

test('JWT rejects expired token', () => {
  const token = signJwt({ sub: 1, role: 'ADMIN' }, SECRET, -10);
  assert.equal(verifyJwt(token, SECRET), null);
});
