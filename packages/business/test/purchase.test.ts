import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { HALF_COUNT, priceBook, readBoxFile, TEMPLATE_CODES, templateOrder, templatesPrice } from '../src/index';

const usual = priceBook([]);
const some = (count: number) => TEMPLATE_CODES.slice(0, count);

test('a few templates cost their own price and bring no components', () => {
  const one = templateOrder(['W-5'], 'ONE', usual)!;
  assert.deepEqual([one.tier, one.price, one.components, one.codes, one.all], ['ONE', 20_000, 0, ['W-5'], false]);
  assert.match(one.title, /W-5 Rumah makan/);
  assert.equal(templateOrder(some(4), 'ONE', usual)!.price, 80_000);
  for (const count of [1, 3, 8, HALF_COUNT + 2]) { const order = templateOrder(some(count), 'ONE', usual)!; assert.equal(order.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0), order.price); assert.ok(order.items.every((item) => item.description.length <= 500)); }
  assert.equal(templateOrder([], 'ONE', usual), null);
  assert.equal(templateOrder(['W-999', 'X-2'], 'HALF', usual), null, 'only real templates count');
});

test('picking many becomes the package by itself, never dearer than the price list', () => {
  for (let count = 1; count <= TEMPLATE_CODES.length; count += 1) assert.equal(templateOrder(some(count), 'ONE', usual)!.price, templatesPrice(some(count), usual), String(count));
  const five = templateOrder(some(5), 'ONE', usual)!;
  assert.deepEqual([five.tier, five.price, five.components, five.codes.includes('X-1')], ['HALF', 99_000, 150, true]);
  const many = templateOrder(some(HALF_COUNT + 1), 'HALF', usual)!;
  assert.deepEqual([many.tier, many.price, many.all, many.codes, many.components], ['ALL', 149_000, true, ['X-2'], 389]);
});

test('a chosen package keeps its price, and a promo that makes everything cheaper wins', () => {
  assert.deepEqual([templateOrder(['W-5'], 'HALF', usual)!.price, templateOrder(['W-5'], 'HALF', usual)!.tier], [99_000, 'HALF']);
  const promo = priceBook([{ code: 'TEMPLATE-ALL', price: 149_000, promo_price: 90_000, promo_until: null }]);
  assert.equal(templateOrder(some(10), 'HALF', promo)!.tier, 'ALL');
  assert.equal(templateOrder(some(2), 'ONE', promo)!.tier, 'ONE');
  assert.ok(templateOrder(some(HALF_COUNT), 'HALF', usual)!.title.length <= 480);
});

test('component files are not taken for templates', () => {
  assert.equal(readBoxFile('X-1 Komponen Pilihan.zip', 'TEMPLATE', [])!.kind, 'LAINNYA');
  assert.equal(readBoxFile('W-5 Rumah Makan.zip', 'JURNAL', [])!.kind, 'TEMPLATE');
  assert.equal(readBoxFile('Catatan.zip', 'JURNAL', [])!.kind, 'JURNAL');
});
