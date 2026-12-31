import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import front from '../cloudflare/front.js';

const html = (text, status = 200) => new Response(text, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'x-vinext-build-id': 'a' } });
let kv, sent, marks, calls;
beforeEach(() => {
  kv = new Map(); sent = []; marks = new Map(); calls = 0;
  globalThis.caches = { default: { match: async (r) => marks.get(r.url), put: async (r, v) => { marks.set(r.url, v); } } };
});
async function open(site, path = '/', init = {}) {
  const waits = [];
  const env = { SITE: { fetch: async (r) => { calls += 1; return site(r, calls); } }, OWNER_BOT: { notify: async (t) => { sent.push(t); return 200; } }, COPIES: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } } };
  const answer = await front.fetch(new Request(`https://x.test${path}`, { ...init, headers: { accept: 'text/html', ...init.headers } }), env, { waitUntil: (p) => waits.push(p) });
  const text = await answer.text(); await Promise.all(waits);
  return { status: answer.status, text, copy: answer.headers.get('x-salinan') };
}

test('a good page passes through and is kept once', async () => {
  assert.equal((await open(() => html('baik'))).text, 'baik');
  assert.equal(kv.get('halaman:/'), 'baik');
  await open(() => html('baru')); assert.equal(kv.get('halaman:/'), 'baik');
});
test('a stopped page is tried again', async () => {
  assert.equal((await open((_, n) => { if (n < 3) throw new Error('cpu'); return html('baik'); })).text, 'baik');
  assert.equal(sent.length, 0);
});
test('a page that keeps failing shows its copy and tells the owner once', async () => {
  kv.set('halaman:/etalase', 'salinan');
  for (let i = 0; i < 2; i += 1) assert.deepEqual(await open(() => html('galat', 500), '/etalase?x=1'), { status: 200, text: 'salinan', copy: '1' });
  assert.equal(sent.length, 1);
});
test('without a copy the visitor gets a short message', async () => { assert.equal((await open(() => { throw new Error('cpu'); })).status, 503); });
test('private links are never kept', async () => { await open(() => html('rahasia'), '/bayar/abc'); await open(() => html('rahasia'), '/penawaran/abc'); await open(() => html('rahasia'), `/demo/${'a'.repeat(64)}`); assert.equal(kv.size, 0); await open(() => html('umum'), '/demo'); assert.equal(kv.size, 1); });
test('missing pages are not kept', async () => { assert.equal((await open(() => html('tidak ada', 404), '/x')).status, 404); assert.equal(kv.size, 0); });
test('a form is sent again with the same content, other posts only once', async () => {
  const init = { method: 'POST', body: '{"a":1}', headers: { 'content-length': '7' } }; const seen = [];
  await open(async (r, n) => { seen.push(await r.text()); if (n < 2) throw new Error('cpu'); return new Response('{}'); }, '/api/inbound', init);
  assert.deepEqual(seen, ['{"a":1}', '{"a":1}']); calls = 0;
  await open(() => { throw new Error('cpu'); }, '/penawaran/abc', init); assert.equal(calls, 1);
});
test('only the main address may appear in search engines', async () => {
  const env = { SITE: { fetch: async () => new Response('x') } };
  const robots = async (host) => (await front.fetch(new Request(`https://${host}/robots.txt`), env, { waitUntil() {} })).headers.get('x-robots-tag');
  assert.equal(await robots('ruangdigital-id.pages.dev'), null);
  assert.equal(await robots('uji.ruangdigital-id.pages.dev'), 'noindex');
});
test('the visitor address comes from Cloudflare, not from the visitor', async () => {
  let seen; const site = (r) => { seen = r.headers.get('x-real-ip'); return new Response('{}'); };
  await open(site, '/penawaran/abc', { method: 'POST', body: 'a', headers: { 'x-real-ip': '1.1.1.1', 'cf-connecting-ip': '9.9.9.9' } }); assert.equal(seen, '9.9.9.9');
  await open(site, '/', { headers: { 'x-real-ip': '1.1.1.1' } }); assert.equal(seen, 'unknown');
});
