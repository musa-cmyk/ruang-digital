import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

process.env.SUPABASE_URL = 'https://db.contoh.test'; process.env.SUPABASE_SECRET_KEY = 'kunci-uji'; process.env.TURNSTILE_SECRET_KEY = 'rahasia-uji';
const { checkRobot, enterForm } = await import('../src/lib/robot.ts');
const { networkOf } = await import('../src/lib/visitor.ts');

let asked = [], verdict, rpc;
globalThis.fetch = async (url, options) => {
  const body = JSON.parse(options.body);
  if (String(url).includes('siteverify')) { asked.push(body); if (verdict instanceof Error) throw verdict; return Response.json(verdict); }
  rpc = { url: String(url), body }; return Response.json('OK');
};
console.error = () => {};
beforeEach(() => { asked = []; rpc = null; verdict = { success: true }; });

test('a passed check is proof, and the same form repeats the same question', async () => {
  assert.equal(await checkRobot('jawaban', 'form-1'), 'PROVEN'); await checkRobot('jawaban', 'form-1'); await checkRobot('jawaban', 'form-2');
  assert.equal(asked[0].idempotency_key, asked[1].idempotency_key); assert.notEqual(asked[0].idempotency_key, asked[2].idempotency_key);
  assert.match(asked[0].idempotency_key, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('no answer is not proof, and Cloudflare is not asked', async () => {
  for (const none of [undefined, null, '']) assert.equal(await checkRobot(none, 'f'), 'UNPROVEN');
  assert.equal(asked.length, 0);
});

test('a made-up, used or oversized answer is refused', async () => {
  for (const code of ['invalid-input-response', 'timeout-or-duplicate']) { verdict = { success: false, 'error-codes': [code] }; assert.equal(await checkRobot('x', 'f'), 'REFUSED'); }
  assert.equal(await checkRobot('x'.repeat(2049), 'f'), 'REFUSED'); assert.equal(await checkRobot({ a: 1 }, 'f'), 'REFUSED');
  assert.equal(await enterForm('DEMO', 'f', 'n', 'x'), 'AGAIN'); assert.equal(rpc, null, 'the database is not bothered');
});

test('trouble on our side never costs the visitor his form', async () => {
  for (const trouble of [new Error('putus'), { success: false, 'error-codes': ['internal-error'] }, { success: false, 'error-codes': ['invalid-input-secret'] }, {}]) { verdict = trouble; assert.equal(await checkRobot('x', 'f'), 'UNPROVEN'); }
  assert.equal(await enterForm('DEMO', 'f', 'n', 'x'), 'OK'); assert.equal(rpc.body.p_proven, false);
  const kept = process.env.TURNSTILE_SECRET_KEY; delete process.env.TURNSTILE_SECRET_KEY; assert.equal(await checkRobot('x', 'f'), 'UNPROVEN'); process.env.TURNSTILE_SECRET_KEY = kept;
});

test('an IPv6 connection counts as one network', () => {
  const home = networkOf('2001:db8:1:2:aaaa:bbbb:cccc:dddd');
  for (const same of ['2001:db8:1:2::1', '2001:0DB8:0001:0002:0:0:0:9']) assert.equal(networkOf(same), home);
  assert.notEqual(networkOf('2001:db8:1:3::1'), home); assert.equal(networkOf('2001:db8::1'), networkOf('2001:db8:0:0:5::')); assert.equal(networkOf('203.0.113.5'), '203.0.113.5'); assert.equal(networkOf('::ffff:203.0.113.5'), '203.0.113.5'); assert.equal(networkOf('unknown'), 'unknown');
});
