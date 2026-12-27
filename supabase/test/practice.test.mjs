import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

// Isolated PostgreSQL (WASM) with every real migration; not a remote or Midtrans test.
const dir = new URL('../migrations/', import.meta.url);
const owner = '11111111-1111-4111-8111-111111111111';
const ws = '33333333-3333-4333-8333-333333333333';
const client = '44444444-4444-4444-8444-444444444444';
const pg = new PGlite();
await pg.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; grant usage on schema public, auth to anon, authenticated, service_role;
  create table auth.users(id uuid primary key);
  create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status text);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb; $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid; $$;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  insert into auth.users values ('${owner}');
`);
const files = readdirSync(dir).filter(name => name.endsWith('.sql')).sort();
for (const file of files) {
  if (file.includes('invoices_payments_gateway')) await pg.exec(`
    insert into public.workspaces(id,name,slug) values ('${ws}','T','t');
    insert into public.user_profiles(workspace_id,auth_user_id,name,email) values ('${ws}','${owner}','T','t@example.invalid');
    insert into public.number_sequences(workspace_id,sequence_key,prefix,padding,next_value) values ('${ws}','QUOTATION','QT-',4,1);
    insert into auth.mfa_factors(user_id,status) values ('${owner}','verified');
    insert into public.clients(id,workspace_id,name,type) values ('${client}','${ws}','Toko','COMPANY');`);
  await pg.exec(readFileSync(new URL(file, dir), 'utf8'));
}
async function as(role, run, aal = 'aal2') {
  await pg.exec(`set role ${role}`);
  await pg.query("select set_config('request.jwt.claims',$1,false)", [role === 'authenticated' ? JSON.stringify({ sub: owner, aal }) : '']);
  try { return await run(); } finally { await pg.exec('reset role'); await pg.query("select set_config('request.jwt.claims','',false)"); }
}
const one = async (sql, params = []) => Object.values((await pg.query(sql, params)).rows[0] ?? {})[0];
const o = (sql, params) => as('authenticated', () => one(sql, params));
const s = (sql, params) => as('service_role', () => one(sql, params));
const fails = (promise, pattern) => assert.rejects(promise, error => pattern.test(error.message) || pattern.test(error.code ?? ''));
const items = (price, quantity = 1) => JSON.stringify([{ description: 'Kerja', quantity, unit: 'paket', unit_price: price }]);
const draft = (price = 1000000) => o('select public.save_invoice_draft(null,$1,$2,null,$3)', [client, '2099-01-01', items(price)]);
const issue = id => o('select public.issue_invoice($1)', [id]);
const issued = async price => { const id = await draft(price); await issue(id); return id; };
const row = async id => (await as('authenticated', () => pg.query('select * from public.invoice_overview where id=$1', [id]))).rows[0];
const token = id => one('select public_token from public.invoices where id=$1', [id]);
const pay = (id, amount, request = crypto.randomUUID(), on = '2026-01-01') => o('select public.record_invoice_payment($1,$2,$3,$4,$5,$6)', [request, id, amount, 'BANK_TRANSFER', on, 'ref']);

const RLS = /42501|permission|row-level/;
const begin = async (id, env = 'SANDBOX') => (await s('select public.begin_gateway_payment($1,$2)', [await token(id), env])).order_id;
const settle = (order, amount, env = 'SANDBOX') => s('select public.settle_gateway_payment($1,$2,$3,$4,$5,$6,$7,now())', [order, env, 'PAID', amount, 'settlement', 'tx', 'qris']);
const count = (table, column, id) => one(`select count(*)::int from public.${table} where ${column}=$1`, [id]);

const mark = (kind, id, practice = true) => o('select public.mark_practice($1,$2,$3)', [kind, id, practice]);
const number = id => one('select invoice_number from public.invoices where id=$1', [id]);
const quote = async () => {
  const made = await o('select public.create_quotation_draft($1,null)', [client]);
  const id = made.quotation.id, version = made.initialVersion.id;
  await as('authenticated', () => pg.query("insert into public.quotation_items(quotation_version_id,description,quantity,unit,unit_price) values ($1,'Kerja',1,'paket',1000000)", [version]));
  return { id, version };
};
const quoteNumber = id => one('select quotation_number from public.quotations where id=$1', [id]);

test('marking a practice invoice gives its number back, and the next real invoice takes it', async () => {
  const id = await issued(500000);
  assert.equal(await number(id), 'INV-0001');
  await pay(id, 200000);
  await mark('invoice', id);
  assert.equal(await number(id), 'UJI-INV-0001');
  assert.equal((await row(id)).is_practice, true);
  assert.equal(await one('select is_test from public.payments'), true, 'a payment typed on a practice invoice is not real money');
  const real = await issued(700000);
  assert.equal(await number(real), 'INV-0001');
  assert.equal((await row(real)).is_practice, false);
});

test('a draft marked first uses the practice series, its payments are tests, and real card payments are refused', async () => {
  const id = await draft();
  await mark('invoice', id);
  assert.equal(await issue(id), 'UJI-INV-0002');
  await pay(id, 1000);
  assert.equal(await one('select bool_and(p.is_test) from public.payments p join public.payment_allocations a on a.payment_id=p.id where a.invoice_id=$1', [id]), true);
  await fails(begin(id, 'PRODUCTION'), /not payable/);
  await begin(id);
  await o('select public.delete_invoice($1)', [id]);
  const next = await draft(); await mark('invoice', next);
  assert.equal(await issue(next), 'UJI-INV-0002', 'a removed practice number is free again');
});

test('a mark can be taken off, and an invoice that saw real money cannot get one', async () => {
  const id = await draft(); await mark('invoice', id); await issue(id);
  await mark('invoice', id, false);
  assert.equal(await number(id), 'INV-0002');
  await settle(await begin(id, 'PRODUCTION'), 1000000, 'PRODUCTION');
  await fails(mark('invoice', id), /real money/);
  assert.equal(await number(id), 'INV-0002');
});

test('a void real invoice keeps its number for good', async () => {
  const id = await issued(1000); const used = await number(id);
  await o('select public.void_invoice($1,$2)', [id, 'salah isi']);
  const later = await draft(); await mark('invoice', later); await issue(later);
  assert.notEqual(await number(await issued(1000)), used);
});

test('a practice quotation takes its invoices along and can be removed even after agreement', async () => {
  const { id, version } = await quote();
  await o('select public.issue_quotation_version($1)', [version]);
  assert.equal(await quoteNumber(id), 'QT-0001');
  const bill = await o('select public.create_invoice_from_quotation($1,null,$2)', [version, '2099-01-01']); await issue(bill);
  await mark('quotation', id);
  assert.equal(await quoteNumber(id), 'UJI-QT-0001');
  assert.match(await number(bill), /^UJI-INV-/);
  await fails(mark('invoice', bill, false), /practice quotation/);
  const real = await quote(); await o('select public.issue_quotation_version($1)', [real.version]);
  assert.equal(await quoteNumber(real.id), 'QT-0001');
  assert.equal(await s('select public.accept_public_quotation($1,$2)', [await one('select public_token from public.quotation_versions where id=$1', [version]), 'Pak Uji']), 'OK');
  await o('select public.delete_invoice($1)', [bill]);
  await o('select public.delete_quotation($1)', [id]);
  assert.equal(await count('quotations', 'id', id), 0);
});

test('a practice draft quotation gets the practice number and passes the mark to its invoice', async () => {
  const { id, version } = await quote();
  await mark('quotation', id);
  await o('select public.issue_quotation_version($1)', [version]);
  assert.match(await quoteNumber(id), /^UJI-QT-/);
  const bill = await o('select public.create_invoice_from_quotation($1,null,$2)', [version, '2099-01-01']);
  assert.equal((await row(bill)).is_practice, true);
  await mark('quotation', id, false);
  assert.match(await quoteNumber(id), /^QT-/);
  assert.equal((await row(bill)).is_practice, false);
  await fails(as('authenticated', () => pg.query("update public.quotations set is_practice=true where id=$1", [id])), RLS);
  await fails(as('authenticated', () => pg.query("update public.quotations set quotation_number='QT-9999' where id=$1", [id])), RLS);
});

test('only the signed-in owner with a second factor may mark', async () => {
  const id = await draft();
  for (const role of ['anon', 'service_role']) await fails(as(role, () => one('select public.mark_practice($1,$2,true)', ['invoice', id])), RLS);
  await fails(as('authenticated', () => one('select public.mark_practice($1,$2,true)', ['invoice', id]), 'aal1'), /42501|authori|MFA|owner/i);
  await fails(o('select public.mark_practice($1,$2,true)', ['client', id]), /Invalid mark/);
  await fails(as('authenticated', () => one("select private.release_document_numbers($1,'INVOICE')", [ws])), RLS);
});
