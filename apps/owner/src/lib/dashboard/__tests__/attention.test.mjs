import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { attentionItems, monthlyMoney } from '../attention.ts';

const today = '2026-12-23';
const invoice = (id, payment_status, due_date) => ({ id, status: payment_status === 'DRAFT' ? 'DRAFT' : 'ISSUED', payment_status, due_date, invoice_number: id, client_name: 'Toko', total: '100', balance: '40' });
const lead = (id, follow_up_date, status = 'NEW', archived_at = null) => ({ id, follow_up_date, status, archived_at, title: 'Situs', contact_name: id });
const quote = (id, status, valid_until = null) => ({ quotation: { id, quotation_number: id }, latestVersion: { status, valid_until, total: '5' } });
const run = (part) => attentionItems({ today, invoices: [], requests: [], leads: [], quotations: [], projects: [], tasks: [], ...part });

test('late work comes first, drafts last, settled work never', () => {
  const items = run({
    invoices: [invoice('draft', 'DRAFT', null), invoice('late', 'OVERDUE', '2026-12-20'), invoice('paid', 'PAID', '2026-12-01'), invoice('void', 'VOID', '2026-12-01'), invoice('soon', 'ISSUED', '2026-12-26'), invoice('far', 'ISSUED', '2026-12-30')],
    requests: [{ id: 'new', status: 'NEW', sender_name: 'A' }, { id: 'old', status: 'ARCHIVED', sender_name: 'B' }],
  });
  assert.deepEqual(items.map((item) => item.id), ['late', 'new', 'soon', 'draft']);
  assert.equal(items[0].late, true);
  assert.equal(items[0].detail, 'Jatuh tempo lewat 3 hari');
  assert.equal(items[0].amount, 40);
});

test('follow-ups show when due and only for open leads', () => {
  const items = run({ leads: [lead('today', today), lead('next', '2026-12-24'), lead('later', '2026-12-28'), lead('lost', today, 'LOST'), lead('gone', today, 'NEW', today), lead('none', null)] });
  assert.deepEqual(items.map((item) => item.id), ['today', 'next']);
});

test('quotations need attention as draft or just before expiry', () => {
  const items = run({ quotations: [quote('draft', 'DRAFT'), quote('ending', 'ISSUED', '2026-12-25'), quote('ended', 'ISSUED', '2026-12-01'), quote('won', 'ACCEPTED', '2026-12-25'), quote('open', 'ISSUED')] });
  assert.deepEqual(items.map((item) => item.id), ['ending', 'draft']);
});

test('projects show when late, nearly due or blocked; tasks when due', () => {
  const project = (id, status, deadline, status_note = null) => ({ status_changed_at: '2026-01-01T00:00:00Z', id, name: id, status, deadline, status_note, progress: 40 });
  const task = (id, due_date) => ({ id, project_id: 'p', title: id, due_date, project_name: 'Situs' });
  const items = run({
    projects: [project('soon', 'IN_PROGRESS', '2026-12-25'), project('late', 'REVIEW', '2026-12-20'), project('stuck', 'BLOCKED', null, 'Akses'), project('far', 'IN_PROGRESS', '2027-02-01'), project('done', 'COMPLETED', '2026-12-01'), project('paused', 'ON_HOLD', '2026-12-01')],
    tasks: [task('t-late', '2026-12-22'), task('t-today', today), task('t-next', '2026-12-24'), task('t-none', null)],
  });
  assert.deepEqual(items.map((item) => item.id), ['late', 't-late', 'stuck', 't-today', 'soon']);
});

test('monthly money ignores tests, reversals, void invoices and other months, by Jakarta date', () => {
  const pay = (amount, paid_at, more = {}) => ({ amount, paid_at, status: 'VALID', is_test: false, ...more });
  const bill = (total, issued_at, status = 'ISSUED') => ({ total, issued_at, status });
  const money = monthlyMoney(
    [pay('100', '2026-11-30T17:30:00Z'), pay('10', '2026-12-31T17:30:00Z'), pay('5', '2026-12-10T00:00:00Z', { is_test: true }), pay('7', '2026-12-10T00:00:00Z', { status: 'REVERSED' }), pay('3', '2026-10-05T00:00:00Z'), pay('9', '2026-06-05T00:00:00Z')],
    [bill('40', '2026-12-01T00:00:00Z'), bill('8', '2026-12-01T00:00:00Z', 'VOID'), bill('6', null, 'DRAFT')], today);
  assert.deepEqual(money.received, [0, 0, 0, 3, 0, 100]);
  assert.deepEqual(money.billed, [0, 0, 0, 0, 0, 40]);
  assert.equal(money.labels.length, 6);
  assert.match(money.labels[5], /^Des/);
  assert.match(monthlyMoney([], [], '2027-02-01').labels[0], /^Sep 26/);
});

test('an accepted quotation asks for its invoice until there is one', () => {
  const accepted = { quotation: { id: 'q', quotation_number: 'QT-0002' }, latestVersion: { id: 'v', status: 'ACCEPTED', accepted_at: '2026-12-23T01:00:00Z', valid_until: null, total: '5' } };
  assert.equal(run({ quotations: [accepted] })[0].title, 'QT-0002 disetujui klien');
  assert.equal(run({ quotations: [accepted], invoices: [{ ...invoice('done', 'PAID', null), quotation_version_id: 'v' }] }).length, 0);
  assert.equal(run({ quotations: [accepted], invoices: [{ ...invoice('void', 'VOID', null), quotation_version_id: 'v' }] }).length, 1);
});

test('a testimonial asks for a look for two weeks, until it is published', () => {
  const item = (id, submitted_at, published_at = null, source = 'CLIENT') => ({ id, source, author_name: id, submitted_at, published_at });
  const items = run({ testimonials: [item('new', '2026-12-22T03:00:00Z'), item('old', '2026-12-01T03:00:00Z'), item('shown', '2026-12-22T03:00:00Z', '2026-12-22T04:00:00Z'), item('own', null, null, 'OWNER')] });
  assert.deepEqual(items.map((entry) => entry.id), ['new']);
});

test('a finished project asks for a testimonial for a month, once', () => {
  const project = (id, status_changed_at, status = 'COMPLETED') => ({ id, status, status_changed_at, client_name: 'Toko', name: id, deadline: null, progress: 100 });
  const items = run({ projects: [project('new', '2026-12-20T02:00:00Z'), project('asked', '2026-12-20T02:00:00Z'), project('old', '2026-11-01T02:00:00Z'), project('open', '2026-12-20T02:00:00Z', 'IN_PROGRESS')], testimonials: [{ id: 't', source: 'CLIENT', author_name: null, submitted_at: null, published_at: null, project_id: 'asked' }] });
  assert.deepEqual(items.map((entry) => entry.id), ['new-kata']);
});

test('practice documents never remind and never count', () => {
  const invoice = { id: 'i', client_name: 'Uji', status: 'ISSUED', payment_status: 'OVERDUE', invoice_number: 'UJI-INV-0001', due_date: '2026-12-01', issued_at: '2026-12-02T03:00:00Z', total: '100', balance: '100', is_practice: true };
  const quotation = { quotation: { id: 'q', quotation_number: null, is_practice: true }, latestVersion: { id: 'v', status: 'DRAFT', total: 1 } };
  assert.deepEqual(attentionItems({ today: '2026-12-27', invoices: [invoice], requests: [], leads: [], quotations: [quotation], projects: [], tasks: [] }), []);
  assert.equal(monthlyMoney([], [invoice], '2026-12-27').billed.at(-1), 0);
  assert.equal(monthlyMoney([], [{ ...invoice, is_practice: false }], '2026-12-27').billed.at(-1), 100);
});

test('new feedback on a free work waits on the dashboard', () => {
  const [item] = run({ feedback: [{ id: 'f', title: 'Jaitke', created_at: '2026-12-22T03:00:00Z' }] });
  assert.equal(item.title, 'Masukan untuk Jaitke'); assert.equal(item.href, '/projects/portfolio#masukan');
});
