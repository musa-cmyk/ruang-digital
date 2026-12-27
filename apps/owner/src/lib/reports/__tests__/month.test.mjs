import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { monthReport } from '../month.ts';

test('a month counts only its own real documents', () => {
  const invoice = (id, issued_at, part = {}) => ({ id, issued_at, status: 'ISSUED', payment_status: 'ISSUED', total: 100, balance: 40, is_practice: false, ...part });
  const report = monthReport({
    month: '2026-12', visitors: 7, projects: [{ start_date: '2026-12-02', status: 'COMPLETED', status_changed_at: '2026-12-20T00:00:00Z' }],
    moves: [{ date: '2026-12-03', direction: 'IN', amount: 60, source: 'Toko' }, { date: '2026-12-04', direction: 'OUT', amount: 20, source: 'Domain' }, { date: '2026-11-30', direction: 'IN', amount: 999, source: 'Lama' }],
    // The last one is already January in Jakarta.
    invoices: [invoice('a', '2026-12-03T00:00:00Z'), invoice('b', '2026-12-03T00:00:00Z', { is_practice: true }), invoice('c', '2026-12-31T18:00:00Z')],
    credits: [{ invoice_id: 'a', amount: 5, created_at: '2026-12-05T00:00:00Z' }, { invoice_id: 'b', amount: 9, created_at: '2026-12-05T00:00:00Z' }],
    requests: [{ created_at: '2026-12-09T00:00:00Z' }], quotations: [{ quotation: { created_at: '2026-12-01T00:00:00Z', is_practice: false }, versions: [{ accepted_at: '2027-01-02T00:00:00Z' }] }],
    records: [{ kind: 'INCIDENT', start_date: '2026-12-09', created_at: '' }],
  });
  const value = (label) => [...report.figures, ...report.sections.flatMap((section) => section.rows)].find((row) => row.label === label)?.value;
  assert.deepEqual(report.figures.map((row) => row.value), [60, 20, 40]);
  assert.deepEqual(['Invoice terbit', 'Nilai yang ditagih', 'Dikurangi nota kredit', 'Pengunjung situs', 'Pesan masuk', 'Penawaran dibuat', 'Penawaran disetujui', 'Proyek selesai', 'Gangguan'].map(value), [1, 100, 5, 7, 1, 1, 0, 1, 1]);
  assert.equal(value('Belum dibayar sampai sekarang (semua bulan)'), 80);
});
