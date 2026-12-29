import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

// Isolated PostgreSQL (WASM) with every real migration; not a remote test.
const dir = new URL('../migrations/', import.meta.url);
const owner = '11111111-1111-4111-8111-111111111111';
const ws = '33333333-3333-4333-8333-333333333333';
const client = '44444444-4444-4444-8444-444444444444';
const pg = new PGlite();
await pg.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema storage;
  create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security; grant usage on schema storage to anon, authenticated; grant all on storage.objects to anon, authenticated; grant usage on schema public, auth to anon, authenticated, service_role;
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

const id = n => `99999999-9999-4999-8999-${String(n).padStart(12, '0')}`;
const start = (n, extra = {}) => { const a = { name: 'Budi Santoso', phone: '+6281234567890', title: 'Template website W-5 Rumah makan', codes: ['W-5'], all: false, price: 20000, ip: 'ip' + n, ...extra }; return s('select public.start_purchase($1,$2,$3,$4,$5,$6,$7,$8)', [id(n), a.name, a.phone, a.title, a.codes, a.all, a.price, a.ip]); };
const see = token => s('select public.get_purchase($1)', [token]);
await pg.query("insert into public.bank_accounts(workspace_id,bank_name,account_number,account_holder_name,is_default,status) values($1,'Bank','000','N',true,'ACTIVE')", [ws]);

test('a purchase shows where to pay, with an amount of its own', async () => {
  const first = await start(1), again = await start(1);
  assert.equal(first.status, 'OK'); assert.equal(first.is_new, true); assert.equal(again.token, first.token); assert.equal(again.is_new, false);
  const page = await see(first.token);
  assert.equal(page.status, 'WAITING'); assert.equal(page.amount, page.price - page.cut); assert.ok(page.cut >= 1 && page.cut <= 199);
  assert.equal(page.bank.bank_name, 'Bank'); assert.equal(page.key, undefined); assert.equal(page.invoice, undefined);
  const amounts = new Set([page.amount]);
  for (let n = 10; n < 60; n += 1) amounts.add((await see((await start(n)).token)).amount);
  assert.equal(amounts.size, 51, 'no two open purchases share an amount');
  assert.equal(await see('f'.repeat(64)), null);
});

test('saying it is paid gives nothing away and tells the owner once', async () => {
  const { token } = await start(2);
  assert.equal((await s('select public.claim_purchase($1,$2)', [token, 'QRIS'])).status, 'NEW');
  assert.equal((await s('select public.claim_purchase($1,$2)', [token, 'DANA'])).status, 'SAME');
  const page = await see(token);
  assert.equal(page.status, 'CLAIMED'); assert.equal(page.method, 'DANA'); assert.equal(page.key, undefined);
  await fails(s('select public.claim_purchase($1,$2)', [token, 'EMAS']), /22023|Invalid/);
});

test('one press makes the client, invoice, payment and key, and a second press nothing', async () => {
  const { token } = await start(3, { codes: ['W-5', 'X-1'], price: 99000, title: 'Paket pilihan: W-5' });
  const row = await one('select id from public.purchases where token=$1', [token]);
  await fails(as('authenticated', () => one('select public.confirm_purchase($1,$2)', [row, 'QRIS']), 'aal1'), /42501|OWNER/);
  assert.equal((await o('select public.confirm_purchase($1,$2)', [row, 'QRIS'])).status, 'OK');
  assert.equal((await o('select public.confirm_purchase($1,$2)', [row, 'QRIS'])).status, 'ALREADY');
  const page = await see(token);
  assert.equal(page.status, 'PAID'); assert.match(page.key, /^[2-9A-Z]{4}-/); assert.match(page.invoice, /^[0-9a-f]{64}$/); assert.match(page.invoice_number, /^INV-/); assert.equal(page.bank, undefined);
  const bill = await s('select public.get_public_invoice($1)', [page.invoice]);
  assert.equal(Number(bill.total), page.amount); assert.equal(Number(bill.paid), page.amount); assert.equal(bill.client_name, 'Budi Santoso'); assert.equal(bill.client_phone, '+6281234567890');
  assert.equal(Number(bill.items[0].total), 99000); assert.equal(Number(bill.discount), page.cut); assert.equal(bill.payments[0].way, 'QRIS');
  await fails(pg.query('update public.invoices set discount=0 where total=$1', [page.amount]), /immutable/);
  assert.equal(await one("select count(*)::int from public.payments where method='E_WALLET'"), 1);
  assert.equal(await one("select count(*)::int from public.cash_entries where category='PRODUCT_SALE'"), 0, 'the money is not counted twice');
  assert.deepEqual(await one('select codes from public.box_keys where token=$1', [page.key]), ['W-5', 'X-1']);
  assert.equal(await o('select public.cancel_purchase($1)', [row]), 'UNKNOWN', 'a paid one cannot be thrown away');
});

test('the same person stays one client, and all templates open with one key', async () => {
  const { token } = await start(4, { name: 'budi santoso', codes: ['X-2'], all: true, price: 149000, title: 'Paket lengkap' });
  await o('select public.confirm_purchase($1,$2)', [await one('select id from public.purchases where token=$1', [token]), 'BANK']);
  assert.equal(await one("select count(*)::int from public.clients where phone='+6281234567890'"), 1);
  assert.equal(await one('select all_templates from public.box_keys where token=$1', [(await see(token)).key]), true);
  assert.equal(await one("select count(*)::int from public.payments where method='BANK_TRANSFER'"), 1);
});

test('cancelling, limits and closed doors', async () => {
  const { token } = await start(5), row = await one('select id from public.purchases where token=$1', [token]);
  assert.equal(await o('select public.cancel_purchase($1)', [row]), 'OK');
  assert.equal((await see(token)).status, 'CANCELLED'); assert.equal((await see(token)).bank, undefined);
  assert.equal((await o('select public.confirm_purchase($1,$2)', [row, 'QRIS'])).status, 'CANCELLED');
  for (let n = 100; n < 110; n += 1) assert.equal((await start(n, { ip: 'sama' })).status, 'OK');
  assert.equal((await start(111, { ip: 'sama' })).status, 'RATE_LIMITED');
  await fails(start(200, { phone: '12345' }), /purchases_buyer_phone/);
  await fails(start(201, { codes: [] }), /buys_something/);
  for (const role of ['anon', 'authenticated']) await fails(as(role, () => one('select public.get_purchase($1)', [token])), /permission denied/);
  await fails(as('anon', () => one('select count(*) from public.purchases')), /permission denied/);
  await fails(s('select public.confirm_purchase($1,$2)', [row, 'QRIS']), /permission denied/);
});

test('the lines are kept as they were bought, and must add up', async () => {
  const items = [{ description: 'Template Rumah makan\nKode W-5', quantity: 1, unit: 'template', unit_price: 20000 }, { description: 'Template Barbershop\nKode W-7', quantity: 1, unit: 'template', unit_price: 20000 }];
  const start9 = (n, price) => s('select public.start_purchase($1,$2,$3,$4,$5,$6,$7,$8,$9)', [id(n), 'Siti', '+6281200000000', '2 template', ['W-5', 'W-7'], false, price, 'ip9', JSON.stringify(items)]);
  await fails(start9(300, 30000), /add up/);
  const { token } = await start9(301, 40000);
  await o('select public.confirm_purchase($1,$2)', [await one('select id from public.purchases where token=$1', [token]), 'DANA']);
  const page = await see(token), bill = await s('select public.get_public_invoice($1)', [page.invoice]);
  assert.deepEqual(bill.items.map((item) => item.description), items.map((item) => item.description));
  assert.equal(Number(bill.total), 40000 - page.cut);
  const row = (await as('authenticated', () => pg.query('select total, discount, paid, balance, payment_status, client_phone from public.invoice_overview where public_token=$1', [page.invoice]))).rows[0];
  assert.deepEqual([Number(row.balance), row.payment_status, Number(row.discount)], [0, 'PAID', page.cut]);
});
