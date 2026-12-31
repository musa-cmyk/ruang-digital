import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canDemo, FIXED_PRICES, MODELS, modelsFor, questionsFor, readOrderForm, safeFileName, shownFileName, TEMPLATE_CODES, TERMS_VERSION } from '../src/index.ts';

const good = { service: 'website', filesBy: 'none', terms: TERMS_VERSION, answers: { story: 'Saya mau situs katering.', goal: ' Pesanan lewat situs ', items: '300', doubts: 'x', lain: 'y' } };

test('keeps only answers that belong to the service', () => {
  const read = readOrderForm(good);
  assert.ok(read.valid);
  assert.deepEqual(read.value.answers, { story: 'Saya mau situs katering.', goal: 'Pesanan lewat situs' });
});
test('refuses an old version of the terms, a missing story and unknown choices', () => {
  assert.match((readOrderForm({ ...good, terms: '2026-01-01' }) as { message: string }).message, /ketentuan/);
  assert.match((readOrderForm({ ...good, answers: {} }) as { message: string }).message, /minimal satu kalimat/);
  for (const bad of [null, 'x', { ...good, service: 'constructor' }, { ...good, filesBy: 'pos' }, { ...good, answers: { story: 'a'.repeat(3000) } }]) assert.equal(readOrderForm(bad).valid, false);
});
test('file names stay readable and harmless', () => {
  assert.deepEqual(safeFileName('Logo Toko (baru).PNG'), { name: 'Logo-Toko-baru.png', type: 'image/png' });
  assert.equal(safeFileName('../../x.jpg')?.name, 'x.jpg');
  for (const bad of ['virus.exe', '.png', 'tanpa', 'a.constructor']) assert.equal(safeFileName(bad), null);
  assert.equal(shownFileName('abc/0123abcd-Logo.png'), 'Logo.png');
});
test('every service has something to show and prices are whole', () => {
  assert.equal(new Set(MODELS.map((model) => model.code)).size, MODELS.length);
  for (const model of MODELS) if (model.page) assert.ok(existsSync(new URL(model.page.startsWith('klien/') ? `../../../apps/website/contoh-klien/${model.page.slice(6)}.kunci` : `../../../apps/website/public/contoh/template/${model.page}.html`, import.meta.url)), model.code);
  for (const model of MODELS) if (model.page?.startsWith('klien/')) assert.ok(!TEMPLATE_CODES.includes(model.code) && !canDemo(model.code), `${model.code} is made to order only`);
  for (const service of ['website', 'kasir', 'sekolah']) assert.ok(modelsFor(service).length);
  assert.ok(FIXED_PRICES.every((line) => Number.isInteger(line.price)));
  assert.ok(questionsFor('kasir').some((question) => question.key === 'items'));
});
