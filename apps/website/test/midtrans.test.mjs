import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { gatewayConfig, gatewayOutcome, gatewayTime, hasValidSignature, keyShape } from '../src/lib/midtrans.ts';

const key = 'test-only-key';
const base = { order_id: 'INV-0001-abc', status_code: '200', gross_amount: '750000.00' };
const sign = (body, secret = key) => createHash('sha512').update(body.order_id + body.status_code + body.gross_amount + secret).digest('hex');

test('only an exact signature is accepted', () => {
  const signed = { ...base, signature_key: sign(base) };
  assert.equal(hasValidSignature(signed, [key]), true);
  assert.equal(hasValidSignature({ ...signed, gross_amount: '1.00' }, [key]), false);
  assert.equal(hasValidSignature({ ...base, signature_key: sign(base, 'other') }, [key]), false);
  for (const signature_key of [undefined, '', 'zz', 5]) assert.equal(hasValidSignature({ ...base, signature_key }, [key]), false);
  assert.equal(hasValidSignature({ ...signed, gross_amount: 750000 }, [key]), false);
});

test('a separate signature key works, and the server key still does for older accounts', () => {
  process.env.MIDTRANS_ENVIRONMENT = 'sandbox';
  process.env.MIDTRANS_SERVER_KEY = 'server';
  process.env.MIDTRANS_SIGNATURE_KEY = 'signature';
  const keys = gatewayConfig().signatureKeys;
  assert.equal(hasValidSignature({ ...base, signature_key: sign(base, 'signature') }, keys), true);
  assert.equal(hasValidSignature({ ...base, signature_key: sign(base, 'server') }, keys), true);
  assert.equal(hasValidSignature({ ...base, signature_key: sign(base, 'other') }, keys), false);
  delete process.env.MIDTRANS_SIGNATURE_KEY;
  assert.deepEqual(gatewayConfig().signatureKeys, ['server']);
});

test('money counts only when settled and not suspicious', () => {
  const outcome = (transaction_status, fraud_status) => gatewayOutcome({ transaction_status, fraud_status });
  assert.equal(outcome('settlement'), 'PAID');
  assert.equal(outcome('capture', 'accept'), 'PAID');
  assert.equal(outcome('capture', 'challenge'), 'PENDING');
  assert.equal(outcome('settlement', 'deny'), 'FAILED');
  assert.equal(outcome('pending'), 'PENDING');
  assert.equal(outcome('expire'), 'FAILED');
  assert.equal(outcome('refund'), 'REFUNDED');
  assert.equal(outcome('partial_refund'), null);
  assert.equal(outcome('something_new'), null);
});

test('times and environment', () => {
  assert.equal(gatewayTime({ settlement_time: '2026-12-23 16:40:00' }), '2026-12-23T16:40:00+07:00');
  assert.equal(gatewayTime({ settlement_time: 'x' }), null);
  delete process.env.MIDTRANS_SERVER_KEY;
  assert.equal(gatewayConfig(), null);
  process.env.MIDTRANS_SERVER_KEY = key;
  for (const off of ['', 'live']) { process.env.MIDTRANS_ENVIRONMENT = off; assert.equal(gatewayConfig(), null); }
  process.env.MIDTRANS_ENVIRONMENT = 'sandbox';
  assert.equal(gatewayConfig().environment, 'SANDBOX');
  process.env.MIDTRANS_ENVIRONMENT = 'production';
  assert.equal(gatewayConfig().environment, 'PRODUCTION');
});

test('key descriptions never contain the key', () => {
  for (const key of ['SB-Mid-server-abcDEF123', 'Mid-server-abcDEF123', 'xyz abcDEF123', '"abcDEF123"']) assert.equal(keyShape(key).includes('abcDEF123'), false);
  assert.match(keyShape('SB-Mid-server-abc'), /^old sandbox server key/);
  assert.match(keyShape('SB-Mid-client-abc'), /^client key/);
});
