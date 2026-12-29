import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cheapestTemplate, discounted, isPriceCode, PRICE_GROUPS, priceBook, promoRows, rowsToday, templatesPrice } from '../src/prices';
import { TEMPLATE_CODES } from '../src/models';

const row = (code: string, price: number, promo_price: number | null = null, promo_until: string | null = null) => ({ code, price, promo_price, promo_until });
test('without any row the prices are the ones in the program', () => {
  const of = priceBook([]);
  assert.deepEqual(of('W-5'), { price: 20_000, was: null, until: null });
  assert.equal(of('TEMPLATE-ALL').price, 149_000); assert.equal(of('UNDANGAN-BASIC').price, 20_000); assert.equal(of('JASA-FIVE').price, 750_000);
  assert.equal(new Set(PRICE_GROUPS.flatMap((group) => group.items.map((item) => item.code))).size, PRICE_GROUPS.flatMap((group) => group.items).length);
  for (const { code } of PRICE_GROUPS.flatMap((group) => group.items)) assert.match(code, /^((TEMPLATE|UNDANGAN|JASA)-[A-Z]{2,12}|[A-Z]-[0-9]{1,3})$/);
  assert.equal(isPriceCode('W-1'), false);
});
test('a template follows the general price until it gets its own', () => {
  const of = priceBook([row('TEMPLATE-ONE', 25_000, 15_000, '2027-01-05'), row('W-15', 75_000)]);
  assert.deepEqual(of('W-5'), { price: 15_000, was: 25_000, until: '2027-01-05' });
  assert.deepEqual(of('W-15'), { price: 75_000, was: null, until: null });
});
test('templates cost no more than the package that holds them', () => {
  const plain = priceBook([]), half = Math.floor(TEMPLATE_CODES.length / 2), first = (count: number) => TEMPLATE_CODES.slice(0, count);
  assert.deepEqual([0, 1, 4, 5, half, half + 1].map((count) => templatesPrice(first(count), plain)), [0, 20_000, 80_000, 99_000, 99_000, 149_000]);
  assert.equal(templatesPrice(['W-15', 'W-5'], priceBook([row('W-15', 75_000)])), 95_000);
  assert.equal(templatesPrice(first(5), priceBook([row('TEMPLATE-ALL', 149_000, 79_000)])), 79_000);
});
test('a promo counts only on its own days', () => {
  const rows = [{ ...row('W-15', 75_000, 50_000, '2027-01-05'), promo_from: '2027-01-02' }];
  assert.deepEqual(['2027-01-01', '2027-01-02', '2027-01-05', '2027-01-06'].map((day) => priceBook(rowsToday(rows, day))('W-15').price), [75_000, 50_000, 50_000, 75_000]);
});
test('a percentage off lands on whole thousands', () => {
  assert.deepEqual([discounted(20_000, 25), discounted(99_000, 30), discounted(1000, 50), discounted(1500, 90)], [15_000, 69_000, null, 1000]);
});
test('one promo covers whole groups', () => {
  const rows = promoRows(['template', 'paket'], 25, '2027-01-01', null, [{ ...row('W-15', 75_000), promo_from: null }]);
  assert.deepEqual(rows.map((item) => [item.code, item.price, item.promo_price]), [['TEMPLATE-HALF', 99_000, 74_000], ['TEMPLATE-ALL', 149_000, 111_000], ['TEMPLATE-ONE', 20_000, 15_000], ['W-15', 75_000, 56_000]]);
  assert.deepEqual(cheapestTemplate(priceBook(rows)), { price: 15_000, was: 20_000, until: null, from: true });
  assert.equal(cheapestTemplate(priceBook([])).from, false);
});
