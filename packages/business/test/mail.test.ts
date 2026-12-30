import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { invoicePdf } from '../src/invoice-pdf';
import { billMail, orderMail, paidMail, practiceMail, purchaseMail, readEmail, receiptMail, testMail } from '../src/mail';
import { receiptSheet, withAgreed, type AgreedSheet } from '../src/project-sheet';
import { validateWebsiteInquiry } from '../src/website-inquiry';

const from = { name: 'Ruang Digital', site: 'contoh.test', whatsapp: 'https://contoh.test/wa' };
const job = { client: 'Rina <b>', name: 'Website Katering', number: 'TT-0001', invoice: 'INV-0001', price: 'Rp800.000', paid: 'Rp400.000', left: 'Rp400.000', deadline: '19 Januari 2027', due: '25 Januari 2027', link: 'https://contoh.test/a' };
const agreed: AgreedSheet = { total: 800000, discount: 0, tax: 0, paid: 400000, items: [{ description: 'Website profil', quantity: 1, unit: 'paket', unit_price: 800000, total: 800000 }], payments: [{ way: 'QRIS', paid_at: '2027-01-04T03:00:00Z', amount: 400000 }], project: { id: 'p', number: 'PRJ-0001', name: 'Website Katering', start: '2027-01-05', deadline: '2027-01-19', token: 'abc' } };
const common = { business: { name: 'Ruang Digital' }, site: 'contoh.test', signer: 'Musa Abdullah', logo: { door: 'M0 0h1v1z', leaf: 'M0 0h1v1z', words: 'M0 0h1v1z', dot: { x: 1, y: 1, r: 1 } } };
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

test('every email has a subject, a page, plain words and its link, and what a client wrote cannot become code', () => {
  for (const mail of [orderMail(from, { ...job, about: 'Website' , date: '2 Januari 2027' }), receiptMail(from, job), billMail(from, job), paidMail(from, job), purchaseMail(from, { ...job, items: 'Template', total: 'Rp20.000', way: 'QRIS' })]) {
    assert.ok(mail.subject.length > 10); assert.ok(mail.html.includes('https://contoh.test/a') && mail.text.includes('https://contoh.test/a'));
    assert.ok(mail.html.includes('Rina &lt;b&gt;') && !mail.html.includes('<b>')); assert.doesNotMatch(mail.html + mail.text, /undefined|null|NaN/);
  }
  assert.match(practiceMail(testMail(from)).subject, /^\[Uji coba\] /);
  assert.ok(!receiptMail(from, { ...job, left: null }).text.includes('Sisa'));
});

test('the receipt says what was agreed and asks for nothing, the last invoice shows the whole price', () => {
  const receipt = text(invoicePdf(receiptSheet({ number: 'TT-0001', practice: false, issued_at: '2027-01-04T03:00:00Z', sheet: agreed, client: { name: 'Rina' } }, common, 'https://contoh.test')));
  for (const words of ['TANDA TERIMA', 'No: TT-0001', 'PRJ-0001', 'Uang muka diterima', 'Rp400.000', 'Rp800.000', 'Sisa saat project jadi', 'contoh.test/pesanan/abc']) assert.ok(receipt.includes(words), words);
  assert.doesNotMatch(receipt, /Pindai QRIS|Bayar di halaman/);
  const bill = { ...common, number: 'INV-0002', status: 'ISSUED' as const, practice: false, issued_at: '2027-01-18T03:00:00Z', due_date: '2027-01-25', notes: null, items: [{ description: 'Pelunasan', quantity: 1, unit: 'paket', unit_price: 400000, total: 400000 }], discount: 0, total: 400000, paid: 0, credited: 0, client: { name: 'Rina' }, payments: [], bank: null, wallets: [], qris: null, link: 'https://contoh.test/bayar/x' };
  const last = text(invoicePdf(withAgreed(bill, agreed, 'https://contoh.test')));
  for (const words of ['Website profil', 'Rp800.000', '-Rp400.000', 'PRJ-0001', 'Bayar di halaman']) assert.ok(last.includes(words), words);
  assert.equal(withAgreed(bill, null, ''), bill);
});

test('an address is tidied or refused, and only someone who is sure must give one', () => {
  assert.equal(readEmail(' Rina@Contoh.test '), 'rina@contoh.test');
  for (const wrong of ['', 'rina', 'a@b', 'a b@c.test', 'a@b.test\r\nBcc: x@y.test', '<a@b.test>', null]) assert.equal(readEmail(wrong), null);
  const ask = { submissionId: '99999999-9999-4999-8999-000000000001', name: 'Rina', phone: '081200000000', service: 'website', message: 'Sudah yakin mau pesan.' };
  assert.equal(validateWebsiteInquiry(ask).valid, true);
  const sure = validateWebsiteInquiry({ ...ask, sure: true });
  assert.ok(!sure.valid && sure.errors.email); assert.equal(validateWebsiteInquiry({ ...ask, sure: true, email: 'rina@contoh.test' }).valid, true);
});
