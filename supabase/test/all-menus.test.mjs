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

const credit = (id, amount, reason = 'Diskon menyusul') => o('select public.issue_credit_note($1,$2,$3)', [id, amount, reason]);
const shown = async id => s('select public.get_public_invoice($1)', [await token(id)]);
const record = (kind, status, more = '', values = '') => o(`insert into public.work_records(workspace_id,kind,title,status${more}) values ('${ws}','${kind}','Contoh ${kind}','${status}'${values}) returning id`);

test('a credit note lowers the balance, never the invoice or the money received', async () => {
  const id = await issued(500000);
  assert.equal(await credit(id, 100000), 'CN-0001');
  let now = await row(id);
  assert.deepEqual([Number(now.total), Number(now.paid), Number(now.credited), Number(now.balance), now.payment_status], [500000, 0, 100000, 400000, 'ISSUED']);
  assert.deepEqual([(await shown(id)).paid, (await shown(id)).credited], [0, 100000]);
  await fails(credit(id, 400001), /exceeds the invoice balance/);
  await fails(pay(id, 400001), /exceeds the invoice balance/);
  await pay(id, 400000);
  now = await row(id);
  assert.deepEqual([Number(now.paid), Number(now.balance), now.payment_status], [400000, 0, 'PAID']);
  await fails(credit(id, 1), /exceeds/);
  await fails(credit(await draft(), 1000), /Only issued/);
  await fails(credit(await issued(1000), 100, ' '), /reason/);
  for (const value of [0, -5, 10.5]) await fails(credit(await issued(1000), value), /whole rupiah/);
  await fails(o('update public.credit_notes set amount=1'), RLS);
  await fails(pg.query('delete from public.credit_notes'), /cannot be deleted/);
});

test('an invoice with only a credit note can still be cancelled, with a payment it cannot', async () => {
  const id = await issued(50000);
  await credit(id, 5000);
  await o('select public.void_invoice($1,$2)', [id, 'Salah nominal']);
  assert.equal((await row(id)).payment_status, 'VOID');
  const paid = await issued(50000);
  await pay(paid, 1000);
  await fails(o('select public.void_invoice($1,$2)', [paid, 'Salah nominal']), /valid payment/);
});

test('a practice credit note has its own number and goes with its invoice', async () => {
  const id = await issued(300000);
  await o("select public.mark_practice('invoice',$1,true)", [id]);
  assert.equal(await credit(id, 1000), 'UJI-CN-0001');
  await fails(o("select public.mark_practice('invoice',$1,false)", [id]), /keeps its mark/);
  await o('select public.delete_invoice($1)', [id]);
  assert.equal(await count('credit_notes', 'invoice_id', id), 0);
  assert.equal(Number(await one("select next_value from public.number_sequences where sequence_key='CREDIT_NOTE_PRACTICE'")), 1);
  assert.equal(Number(await one("select next_value from public.number_sequences where sequence_key='CREDIT_NOTE'")), 3);
});

test('lists keep to their own statuses, dates and links, and leave a trace', async () => {
  const id = await record('INCIDENT', 'OPEN');
  await fails(record('INCIDENT', 'ACTIVE'), /work_records_status/);
  await fails(record('OTHER', 'OPEN'), /23514|check/);
  await fails(record('DOCUMENT', 'ACTIVE', ',link', ",'javascript:alert(1)'"), /23514|check/);
  await fails(record('CONTRACT', 'ACTIVE', ',start_date,end_date', ",'2026-02-01','2026-01-01'"), /work_records_dates/);
  await o("update public.work_records set status='DONE' where id=$1", [id]);
  await o("update public.work_records set note='Kabel lepas' where id=$1", [id]);
  assert.equal(await one("select count(*)::int from public.audit_logs where entity_id=$1", [id]), 2);
  assert.equal(await one("select after_state->>'kind' from public.audit_logs where entity_id=$1 limit 1", [id]), 'INCIDENT');
  await fails(o("update public.work_records set kind='REQUEST' where id=$1", [id]), RLS);
  await o('delete from public.work_records where id=$1', [id]);
  await fails(s('select count(*) from public.work_records'), RLS);
  await fails(as('anon', () => pg.query('select * from public.briefs')), RLS);
});

test('a client named in a list cannot be removed', async () => {
  const other = await o(`insert into public.clients(workspace_id,name,type) values ('${ws}','Bu Contoh','INDIVIDUAL') returning id`);
  await record('CONTRACT', 'ACTIVE', ',client_id', `,'${other}'`);
  await o("update public.clients set status='ARCHIVED', archived_at=now() where id=$1", [other]);
  await fails(o("select public.delete_archived_record('clients',$1)", [other]), /in use/);
});

test('design sheets number themselves and come once per message', async () => {
  const request = await o(`insert into public.inbound_requests(workspace_id,source,sender_name,sender_phone,message) values ('${ws}','WEBSITE','Pak Uji','080000000000','Halo') returning id`);
  const make = (title, inbound = null) => o(`insert into public.briefs(workspace_id,title,inbound_request_id) values ('${ws}',$1,$2) returning number`, [title, inbound]);
  assert.equal(await make('Satu', request), 1);
  assert.equal(await make('Dua'), 2);
  await fails(make('Lagi', request), /idx_briefs_inbound/);
  await fails(o(`insert into public.briefs(workspace_id,title,answers) values ('${ws}','Tiga','[]')`), /23514|check/);
  await o("update public.briefs set outline='Garis besar', status='DISCUSS' where number=2");
  await fails(o('update public.briefs set number=9 where number=2'), RLS);
});

test('the digest is for the server only and counts real things', async () => {
  await record('MAINTENANCE', 'ACTIVE', ',end_date', ',current_date + 3');
  await record('MAINTENANCE', 'ACTIVE', ',end_date', ',current_date + 60');
  const digest = await s('select public.get_owner_digest()');
  assert.equal(digest.messages.length, 1);
  assert.equal(digest.briefs.length, 2);
  assert.equal(digest.records.filter(item => item.kind === 'MAINTENANCE').length, 1);
  assert.ok(digest.invoices.every(item => item.balance > 0));
  assert.equal(digest.received, 401000 * (new Date().toISOString().startsWith('2026-01') ? 1 : 0));
  for (const role of ['anon', 'authenticated']) await fails(as(role, () => one('select public.get_owner_digest()')), RLS);
});
