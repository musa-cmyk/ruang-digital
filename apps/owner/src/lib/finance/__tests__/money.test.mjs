import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { bySource, moneyMoves, monthTotals, projectMoney, shiftMonth, total } from '../money.ts';

const pay = (values) => ({ id: 'p', paidAt: '2026-12-10T03:00:00Z', amount: 1000000, status: 'VALID', isTest: false, clientName: 'Toko', invoiceId: 'i', invoiceNumber: 'INV-0001', ...values });
const entry = (values) => ({ id: 'e', workspace_id: 'w', direction: 'OUT', entry_date: '2026-12-05', description: 'Domain', category: 'DOMAIN_HOSTING', amount: 250000, project_id: null, note: null, ...values });

test('practice and reversed payments never count as money', () => {
  const moves = moneyMoves([pay(), pay({ isTest: true }), pay({ status: 'REVERSED' })], [entry(), entry({ direction: 'IN', category: 'PRODUCT_SALE', amount: 39000 })]);
  assert.equal(total(moves, 'IN'), 1039000); assert.equal(total(moves, 'OUT'), 250000);
});

test('a payment late at night belongs to the Jakarta month', () => {
  const moves = moneyMoves([pay({ paidAt: '2026-11-30T18:00:00Z' })], []);
  assert.equal(moves[0].date, '2026-12-01'); assert.equal(total(moves, 'IN', '2026-12'), 1000000); assert.equal(total(moves, 'IN', '2026-11'), 0);
});

test('months run in order across a year change, empty ones included', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12'); assert.equal(shiftMonth('2026-12', 1), '2027-01');
  const months = monthTotals(moneyMoves([], [entry({ entry_date: '2025-12-31' })]), '2026-02', 4);
  assert.deepEqual(months.map((row) => [row.month, row.out]), [['2025-11', 0], ['2025-12', 250000], ['2026-01', 0], ['2026-02', 0]]);
});

test('sources are grouped, largest first', () => {
  const moves = moneyMoves([pay(), pay({ clientName: 'Sekolah', amount: 3000000 }), pay()], []);
  assert.deepEqual(bySource(moves, 'IN', '2026'), [{ source: 'Sekolah', count: 1, amount: 3000000 }, { source: 'Toko', count: 2, amount: 2000000 }]);
});

test('project profit counts only its own quotation and its own costs', () => {
  const [a, b] = projectMoney([{ id: 'a', name: 'A', clientName: 'T', quotationId: 'q', agreed: 2000000 }, { id: 'b', name: 'B', clientName: 'T', quotationId: null, agreed: null }],
    [{ quotationId: 'q', amount: 1000000 }, { quotationId: 'x', amount: 9 }], [entry({ project_id: 'a' }), entry()]);
  assert.deepEqual([a.received, a.spent, a.now, a.expected], [1000000, 250000, 750000, 1750000]);
  assert.deepEqual([b.received, b.spent, b.now, b.expected], [0, 0, 0, null]);
});
