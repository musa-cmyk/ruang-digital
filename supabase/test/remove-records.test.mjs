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

const remove = (kind, id, aal = 'aal2') => as('authenticated', () => one('select public.delete_archived_record($1,$2)', [kind, id]), aal);
const make = (table, columns, values) => o(`insert into public.${table}(workspace_id,${columns}) values ('${ws}',${values}) returning id`);
const archive = (table, id) => o(table === 'leads' ? 'update public.leads set archived_at=now() where id=$1' : `update public.${table} set status='ARCHIVED'${table === 'clients' ? ',archived_at=now()' : ''} where id=$1`, [id]);

test('archived first, then gone; only the name stays in the log', async () => {
  const id = await make('clients', 'name,type', "'Klien Uji','INDIVIDUAL'");
  await o("insert into public.client_contacts(client_id,name) values ($1,'Bu Uji')", [id]);
  await fails(remove('clients', id), /Archive the record/);
  await archive('clients', id);
  await fails(o('delete from public.clients where id=$1', [id]), /./);
  await remove('clients', id);
  assert.equal(await count('clients', 'id', id), 0);
  assert.equal(await count('client_contacts', 'client_id', id), 0);
  assert.deepEqual(await one("select before_state from public.audit_logs where entity_id=$1 and action='DELETE'", [id]), { name: 'Klien Uji' });
  await fails(remove('clients', id), /not found/);
});

test('a client with an invoice stays', async () => {
  await issued(100000);
  await archive('clients', client);
  await fails(remove('clients', client), /in use/);
  assert.equal(await count('clients', 'id', client), 1);
});

test('a message that became a lead goes after its lead', async () => {
  const request = await make('inbound_requests', 'source,sender_name,sender_phone,message', "'WEBSITE','Pak Uji','080000000000','Halo'");
  const lead = await make('leads', 'title,contact_name,source,inbound_request_id', `'Web','Pak Uji','WEBSITE','${request}'`);
  await o("update public.inbound_requests set status='CONVERTED', converted_lead_id=$2 where id=$1", [request, lead]);
  await archive('leads', lead);
  await fails(remove('inbound_requests', request), /Archive the record/);
  await remove('leads', lead);
  assert.equal(await one('select status from public.inbound_requests where id=$1', [request]), 'ARCHIVED');
  await remove('inbound_requests', request);
  assert.equal(await count('inbound_requests', 'id', request), 0);
});

test('only the owner, and only the three kinds', async () => {
  const id = await make('leads', 'title,contact_name,source', "'Web','X Y','WEBSITE'");
  await archive('leads', id);
  await fails(remove('leads', id, 'aal1'), RLS);
  for (const role of ['anon', 'service_role']) await fails(as(role, () => one('select public.delete_archived_record($1,$2)', ['leads', id])), RLS);
  await fails(remove('payments', id), /Unknown kind/);
  await fails(o('delete from public.leads where id=$1', [id]), /./);
  await remove('leads', id);
});
