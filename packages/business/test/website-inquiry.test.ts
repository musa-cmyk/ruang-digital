import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { normalizePhone, validateWebsiteInquiry } from '../src/website-inquiry.ts';

const valid = { submissionId: '11111111-1111-4111-8111-111111111111', name: ' Budi ', phone: '0812-3456-7890', service: 'kasir', message: 'Butuh kasir untuk toko bangunan.' };

test('valid inquiry is trimmed and its phone normalized', () => {
  const result = validateWebsiteInquiry(valid);
  assert.ok(result.valid);
  assert.equal(result.value.name, 'Budi');
  assert.equal(result.value.phone, '+6281234567890');
});

test('phone formats', () => {
  assert.equal(normalizePhone('62 812 3456 7890'), '+6281234567890');
  assert.equal(normalizePhone('+65 9123 4567'), '+6591234567');
  for (const bad of ['', '0812', 'abc', '08123456789012345678']) assert.equal(normalizePhone(bad), null);
});

test('missing, malformed and oversized input is rejected per field', () => {
  for (const input of [null, [], 'x']) assert.equal(validateWebsiteInquiry(input).valid, false);
  for (const [field, value] of [['name', 'a'], ['phone', '123'], ['email', 'salah'], ['service', 'admin'], ['message', 'x'.repeat(2801)], ['submissionId', '1']]) {
    const result = validateWebsiteInquiry({ ...valid, [field]: value });
    assert.ok(!result.valid);
    assert.deepEqual(Object.keys(result.errors), [field]);
  }
});
