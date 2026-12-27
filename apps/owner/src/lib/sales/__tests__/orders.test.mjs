import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ordersFrom } from '../orders.ts';

const version = (id, accepted_at = null) => ({ id, accepted_at, created_at: '2026-12-01', total: 100 });
const quote = (id, versions, part = {}) => ({ quotation: { id, quotation_number: id, client_id: 'c', is_practice: false, created_at: '2026-12-01', ...part }, versions });
const bill = (quotation_version_id, paid, part = {}) => ({ id: `i-${quotation_version_id}`, quotation_version_id, status: 'ISSUED', payment_status: 'ISSUED', total: 100, credited: 0, paid, is_practice: false, ...part });
const project = (quotation_version_id, status) => ({ id: 'p', name: 'P', quotation_version_id, status, progress: 10 });
const step = (quotes, bills = [], projects = []) => ordersFrom(quotes, bills, projects, new Map([['c', 'Toko']])).map((order) => order.step);

test('each order says what comes next', () => {
  const won = [quote('a', [version('v2'), version('v1', '2026-12-05')])];
  assert.deepEqual(step([quote('a', [version('v1')])]), []);
  assert.deepEqual(step([quote('a', [version('v1', '2026-12-05')], { is_practice: true })]), []);
  assert.deepEqual(step(won), ['BILL']);
  assert.deepEqual(step(won, [bill('v1', 0, { status: 'DRAFT' })]), ['BILL']);
  assert.deepEqual(step(won, [bill('v1', 0)]), ['PAY']);
  assert.deepEqual(step(won, [bill('v1', 50)]), ['START']);
  assert.deepEqual(step(won, [bill('v1', 50)], [project('v1', 'IN_PROGRESS')]), ['WORK']);
  assert.deepEqual(step(won, [bill('v1', 50)], [project('v1', 'COMPLETED')]), ['PAY']);
  assert.deepEqual(step(won, [bill('v1', 90, { credited: 10 })], [project('v1', 'COMPLETED')]), ['DONE']);
  assert.deepEqual(step(won, [bill('v1', 0, { status: 'VOID' })]), ['BILL']);
});
