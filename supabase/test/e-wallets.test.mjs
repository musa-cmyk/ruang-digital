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

const save = (provider, value, holder = 'Musa', active = true, aal = 'aal2') => as('authenticated', () => one('select public.save_e_wallet($1,$2,$3,$4)', [provider, value, holder, active]), aal);
const shown = async id => (await s('select public.get_public_invoice($1)', [await token(id)])).wallets;

test('an invoice page lists the active e-wallets, one number each', async () => {
  const id = await issued(500000);
  assert.deepEqual(await shown(id), []);
  await save('GOPAY', '081200000003'); await save('DANA', '081200000001'); await save('OVO', '081200000002');
  assert.deepEqual((await shown(id)).map(wallet => wallet.provider), ['DANA', 'OVO', 'GOPAY']);
  await save('DANA', '081200000009', ' Musa Abdullah ');
  await save('OVO', '081200000002', 'Musa', false);
  assert.deepEqual(await shown(id), [{ provider: 'DANA', number: '081200000009', holder_name: 'Musa Abdullah' }, { provider: 'GOPAY', number: '081200000003', holder_name: 'Musa' }]);
  assert.equal(await one("select count(*)::int from public.audit_logs where entity_type='e_wallets'"), 5);
});

test('a wrong number, name or provider is refused', async () => {
  for (const value of ['1234', '+6281200000001', '0812 0000 0001', '']) await fails(save('DANA', value), /23514|check/);
  await fails(save('DANA', '081200000001', ' '), /23514|check/);
  await fails(save('LINKAJA', '081200000001'), /23514|check/);
});

test('changing where money goes needs a code, also when signing in does not', async () => {
  await fails(save('DANA', '081200000001', 'X Y', true, 'aal1'), RLS);
  await pg.query('insert into private.owner_security(workspace_id, mfa_required) values ($1, false) on conflict (workspace_id) do update set mfa_required=false', [ws]);
  await fails(save('DANA', '081200000001', 'X Y', true, 'aal1'), /code is required|42501/);
  assert.equal(await as('authenticated', () => one("select count(*)::int from public.e_wallets"), 'aal1'), 3, 'reading follows the sign-in rule');
  await pg.query('update private.owner_security set mfa_required=true');
  for (const role of ['anon', 'service_role']) await fails(as(role, () => one('select public.save_e_wallet($1,$2,$3,true)', ['DANA', '081200000001', 'X Y'])), RLS);
  await fails(as('authenticated', () => pg.query("update public.e_wallets set number='081299999999'")), RLS);
  await fails(as('anon', () => pg.query('select * from public.e_wallets')), RLS);
  await fails(as('service_role', () => pg.query('select * from public.e_wallets')), RLS);
});

test('an e-wallet transfer is recorded as its own way of paying', async () => {
  const id = await issued(300000);
  await o('select public.record_invoice_payment($1,$2,$3,$4,$5,$6)', [crypto.randomUUID(), id, 300000, 'E_WALLET', '2026-01-01', 'DANA']);
  assert.equal((await row(id)).payment_status, 'PAID');
  await fails(o('select public.record_invoice_payment($1,$2,$3,$4,$5,$6)', [crypto.randomUUID(), await issued(1000), 1000, 'DANA', '2026-01-01', '']), /Invalid payment/);
});

test('the QRIS code has its own place on the invoice', async () => {
  const code = '000201' + '0'.repeat(120), id = await issued(200000);
  const page = async () => s('select public.get_public_invoice($1)', [await token(id)]);
  assert.equal((await page()).qris, null);
  await fails(save('QRIS', '081200000001'), /23514|check/);
  await fails(save('DANA', code), /23514|check/);
  await fails(save('QRIS', code, 'Toko', true, 'aal1'), RLS);
  await save('QRIS', code, 'Toko Contoh, Service');
  assert.deepEqual((await page()).qris, { payload: code, name: 'Toko Contoh, Service' });
  assert.ok((await page()).wallets.every(wallet => wallet.provider !== 'QRIS'));
  await save('QRIS', code, 'Toko Contoh, Service', false);
  assert.equal((await page()).qris, null);
});

test('showing and hiding needs no code and never touches the number', async () => {
  const id = await issued(100000), show = (provider, value, aal = 'aal2') => as('authenticated', () => one('select public.set_e_wallet_shown($1,$2)', [provider, value]), aal);
  const listed = async () => (await shown(id)).map(wallet => wallet.provider);
  await save('DANA', '081200000001', 'Musa');
  await show('DANA', false);
  assert.ok(!(await listed()).includes('DANA'));
  await fails(show('DANA', true, 'aal1'), RLS);
  await pg.query('update private.owner_security set mfa_required=false');
  await show('DANA', true, 'aal1');
  await pg.query('update private.owner_security set mfa_required=true');
  assert.deepEqual((await shown(id)).find(wallet => wallet.provider === 'DANA'), { provider: 'DANA', number: '081200000001', holder_name: 'Musa' });
  await show('DANA', true);
  await fails(show('LINKAJA', true), /not found/);
  for (const role of ['anon', 'service_role']) await fails(as(role, () => one('select public.set_e_wallet_shown($1,$2)', ['DANA', false])), RLS);
});
