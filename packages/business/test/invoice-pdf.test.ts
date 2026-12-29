import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { invoicePdf, localPhone, type InvoiceSheet } from '../src/invoice-pdf';

const sheet: InvoiceSheet = { number: 'INV-0001', status: 'ISSUED', practice: false, issued_at: '2026-12-30T02:00:00Z', due_date: '2026-12-30', notes: null, items: [{ description: 'Template Rumah makan\nKode W-5', quantity: 1, unit: 'template', unit_price: 20000, total: 20000 }], discount: 48, total: 19952, paid: 19952, credited: 0, client: { name: 'Aji (contoh) 🙂', phone: '+6281234567890' }, business: { name: 'Ruang Digital', phone: '081200000000', email: 'halo@contoh.test' }, payments: [{ way: 'QRIS', paid_at: '2026-12-30T02:00:00Z', amount: 19952 }], bank: null, wallets: [], qris: { size: 9, path: 'M4 4h1v1h-1z', name: 'Contoh' }, link: 'https://contoh.test/bayar/a', site: 'contoh.test', signer: 'Musa Abdullah', logo: { door: 'M150 462.5 218.7 429V761Z', leaf: 'M295 560H388Z', words: 'M1 2C1 2 3 4 5 6Z', dot: { x: 1, y: 1, r: 1 } } };
const read = (change: Partial<InvoiceSheet> = {}) => new TextDecoder().decode(invoicePdf({ ...sheet, ...change }));

test('a paid invoice says what, for whom, how much and how it was paid', () => {
  const file = read();
  for (const words of ['No: INV-0001', '0812-3456-7890', 'Template Rumah makan', 'Kode W-5', 'Rp20.000', '-Rp48', 'Rp19.952', 'Lunas', 'QRIS, Rp19.952', 'Musa Abdullah']) assert.match(file, new RegExp(words), words);
  assert.ok(file.includes('(Aji \\(contoh\\))'), 'brackets are written safely and a picture letter is left out');
  assert.doesNotMatch(file, /Pindai QRIS|contoh\.test\/bayar/, 'nothing left to pay');
  assert.equal((file.match(/\/Type \/Page /g) ?? []).length, 1);
});

test('an open one shows where to pay, a draft and a cancelled one do not', () => {
  const open = read({ paid: 0, payments: [] });
  assert.match(open, /Pindai QRIS/); assert.match(open, /\/URI \(https:\/\/contoh\.test\/bayar\/a\)/); assert.match(open, /Belum lunas/);
  for (const status of ['DRAFT', 'VOID'] as const) assert.doesNotMatch(read({ status, paid: 0, payments: [] }), /Pindai QRIS|\/URI/);
});

test('every object lies where the table says, also with many pages', () => {
  const file = read({ items: Array.from({ length: 40 }, () => sheet.items[0]!) });
  assert.ok((file.match(/\/Type \/Page /g) ?? []).length > 2);
  const rows = [...file.matchAll(/^(\d{10}) 00000 n $/gm)];
  rows.forEach((row, index) => assert.ok(file.startsWith(`${index + 1} 0 obj`, Number(row[1])), `object ${index + 1}`));
  assert.equal(localPhone('+6281234567890'), '0812-3456-7890'); assert.equal(localPhone('+1 555 000'), '+1 555 000');
});
