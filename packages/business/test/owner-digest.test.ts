import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerOwner, morningText, type OwnerDigest } from '../src/owner-digest.ts';

const empty: OwnerDigest = { today: '2026-12-28', messages: [], invoices: [], drafts: 0, briefs: [], projects: [], tasks: [], records: [], reviews: 0, visitors: 4, received: 0 };
const busy: OwnerDigest = {
  ...empty, messages: [{ name: 'Bu Rina', company: 'Toko Kue', days: 0 }], drafts: 1, received: 1500000,
  invoices: [{ number: 'INV-0001', client: 'Toko A', due: '2026-12-26', balance: 750000 }, { number: 'INV-0002', client: 'Toko B', due: '2027-01-20', balance: 250000 }],
  briefs: [{ number: 1, title: 'Katalog kue', status: 'READY' }], projects: [{ name: 'Situs A', status: 'IN_PROGRESS', deadline: '2026-12-29' }, { name: 'Situs B', status: 'ON_HOLD', deadline: '2026-12-01' }],
  tasks: [{ title: 'Pasang foto', due: '2026-12-28' }], records: [{ kind: 'INCIDENT', title: 'Kasir mati', date: null }, { kind: 'MAINTENANCE', title: 'Cek cadangan', date: '2026-12-30' }],
};

test('a quiet morning is short, a busy one names what waits', () => {
  assert.equal(morningText(empty), 'Ruang Digital, Senin, 28 Desember\n\nTidak ada yang menunggu hari ini.\n\nPengunjung situs kemarin: 4');
  const text = morningText(busy);
  for (const part of ['Bu Rina, Toko Kue (hari ini)', 'Toko A, Rp750.000, jatuh tempo lewat 2 hari (INV-0001)', 'Pasang foto (hari ini)', 'Situs A (tenggat besok)', 'Gangguan: Kasir mati', 'Perawatan: Cek cadangan (2 hari lagi)', 'R-1 Katalog kue (siap ditawarkan)', '1 penawaran masih draft.']) assert.ok(text.includes(part), part);
  assert.ok(!text.includes('Toko B') && !text.includes('Situs B'));
});

test('questions in plain words and commands get the right answer', () => {
  for (const question of ['siapa yang belum bayar?', '/belumbayar', 'tagihan']) { const text = answerOwner(question, busy)!; assert.ok(text.startsWith('Belum dibayar, total Rp1.000.000') && text.includes('Toko B')); }
  assert.equal(answerOwner('siapa belum bayar', empty), 'Tidak ada tagihan yang belum dibayar.');
  assert.ok(answerOwner('/ringkasan', busy)!.startsWith('Ruang Digital'));
  assert.ok(answerOwner('ada pesan baru?', busy)!.includes('Bu Rina'));
  assert.ok(answerOwner('/rancangan', busy)!.includes('R-1'));
  assert.ok(answerOwner('/uang', busy)!.includes('Rp1.500.000'));
  assert.ok(answerOwner('/perawatan', busy)!.includes('Kasir mati'));
  assert.ok(answerOwner('/proyek', busy)!.includes('Situs B, ditunda'));
  assert.equal(answerOwner('resep rendang', busy), null);
});

test('long lists stay readable', () => {
  const many = { ...empty, messages: Array.from({ length: 40 }, (_, index) => ({ name: `Orang ${index}`, company: null, days: 1 })) };
  assert.ok(morningText(many).length < 1000 && morningText(many).includes('dan 34 lagi'));
});
