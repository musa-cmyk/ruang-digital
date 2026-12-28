import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { lines, productSlug, promoState } from '../src/store.ts';

const promo = (from: string | null, until: string | null) => ({ price: 39000, promo_price: until || from ? 29000 : null, promo_from: from, promo_until: until });
test('a promo runs from its first to its last day, both included', () => {
  assert.equal(promoState(promo(null, null), '2026-12-27'), 'NONE');
  assert.equal(promoState(promo('2026-12-28', '2026-12-31'), '2026-12-27'), 'SCHEDULED');
  assert.equal(promoState(promo('2026-12-27', '2026-12-31'), '2026-12-27'), 'RUNNING');
  assert.equal(promoState(promo(null, '2026-12-27'), '2026-12-27'), 'RUNNING');
  assert.equal(promoState(promo(null, '2026-12-26'), '2026-12-27'), 'ENDED');
  assert.equal(promoState({ ...promo(null, null), promo_price: 29000 }, '2030-01-01'), 'RUNNING');
  assert.equal(promoState(promo('2026-12-28', null), '2026-12-27'), 'SCHEDULED');
});
test('names become clean addresses, lists drop bullets and blanks', () => {
  assert.equal(productSlug('  Buku Nilai Kelas (Excel)! '), 'buku-nilai-kelas-excel');
  assert.equal(productSlug('Café'), 'cafe');
  assert.deepEqual(lines('- Satu\n\n• Dua '), ['Satu', 'Dua']);
  assert.deepEqual(lines(null), []);
});
