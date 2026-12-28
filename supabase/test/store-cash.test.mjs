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

test('a practice invoice can be removed with its sandbox payments, and the removal is logged', async () => {
  const id = await issued(500000);
  await settle(await begin(id), 500000);
  assert.equal((await row(id)).payment_status, 'PAID');
  await o('select public.delete_invoice($1)', [id]);
  for (const [table, column] of [['invoices', 'id'], ['invoice_items', 'invoice_id'], ['payment_allocations', 'invoice_id'], ['gateway_transactions', 'invoice_id']]) assert.equal(await count(table, column, id), 0, table);
  assert.equal(await one('select count(*)::int from public.payments where is_test'), 0);
  const log = (await pg.query("select before_state from public.audit_logs where entity_id=$1 and action='DELETE'", [id])).rows[0].before_state;
  assert.equal(log.items.length, 1); assert.ok(!('public_token' in log));
});

test('an invoice that touched real money stays, even after the payment was reversed', async () => {
  const id = await issued(500000);
  const payment = await pay(id, 200000);
  await fails(o('select public.delete_invoice($1)', [id]), /real money/);
  await o('select public.reverse_payment($1,$2)', [payment, 'salah catat']);
  await fails(o('select public.delete_invoice($1)', [id]), /real money/);
  const open = await issued(500000);
  await begin(open, 'PRODUCTION');
  await fails(o('select public.delete_invoice($1)', [open]), /real money/);
});

test('the guards still hold outside the removal functions', async () => {
  const id = await issued(500000);
  await o('select public.delete_invoice($1)', [await issued(1000)]);
  await fails(pg.query('delete from public.invoices where id=$1', [id]), /cannot be deleted/);
  await fails(pg.query('delete from public.quotations'), /prohibited/);
  await fails(as('authenticated', () => pg.query('delete from public.invoices where id=$1', [id])), RLS);
  await fails(as('authenticated', () => pg.query('select public.delete_invoice($1)', [id]), 'aal1'), /42501|AAL2/);
  for (const role of ['anon', 'service_role']) await fails(as(role, () => pg.query('select public.delete_invoice($1)', [id])), RLS);
});

async function quote() {
  const id = await o('insert into public.quotations(workspace_id,client_id) values ($1,$2) returning id', [ws, client]);
  const version = await o('insert into public.quotation_versions(quotation_id,version_number,scope,valid_until) values ($1,1,$2,$3) returning id', [id, 'Katalog', '2099-01-01']);
  await o('insert into public.quotation_items(quotation_version_id,description,quantity,unit,unit_price) values ($1,$2,1,$3,500000) returning id', [version, 'Situs', 'paket']);
  await o('select public.issue_quotation_version($1)', [version]);
  return { id, version };
}

test('a quotation can be removed until it is agreed, billed or worked on', async () => {
  const free = await quote();
  await o('insert into public.quotation_versions(quotation_id,version_number) values ($1,2) returning id', [free.id]);
  await o('select public.delete_quotation($1)', [free.id]);
  assert.equal(await count('quotations', 'id', free.id), 0); assert.equal(await count('quotation_versions', 'quotation_id', free.id), 0); assert.equal(await count('quotation_items', 'quotation_version_id', free.version), 0);
  const billed = await quote();
  const invoice = await o('select public.create_invoice_from_quotation($1,50,$2)', [billed.version, '2099-01-01']);
  await fails(o('select public.delete_quotation($1)', [billed.id]), /in use/);
  await o('select public.delete_invoice($1)', [invoice]);
  await o('select public.delete_quotation($1)', [billed.id]);
  const agreed = await quote();
  await s('select public.accept_public_quotation($1,$2)', [await one('select public_token from public.quotation_versions where id=$1', [agreed.version]), 'Bu Contoh']);
  await fails(o('select public.delete_quotation($1)', [agreed.id]), /Agreed/);
  const log = (await pg.query("select before_state::text t from public.audit_logs where entity_id=$1 and action='DELETE'", [free.id])).rows[0].t;
  assert.ok(!log.includes('public_token'));
});

const spend = (values = {}) => { const v = { direction: 'OUT', entry_date: '2026-01-02', description: 'Domain', category: 'DOMAIN_HOSTING', amount: 250000, ...values }; const k = Object.keys(v); return o(`insert into public.cash_entries(workspace_id,${k.join(',')}) values ($1,${k.map((_, i) => `$${i + 2}`).join(',')}) returning id`, [ws, ...Object.values(v)]); };

test('money entries follow their rules and every change is logged', async () => {
  const id = await spend();
  await o('update public.cash_entries set amount=300000 where id=$1 returning id', [id]);
  await spend({ direction: 'IN', category: 'PRODUCT_SALE', description: 'Lynk.id' });
  await fails(spend({ amount: 0 }), /check/); await fails(spend({ amount: 10.5 }), /check/);
  await fails(spend({ category: 'PRODUCT_SALE' }), /category/); await fails(spend({ entry_date: '2099-01-01' }), /future/);
  await fails(o("update public.cash_entries set direction='IN' where id=$1", [id]), RLS);
  assert.equal((await as('authenticated', () => pg.query('select * from public.cash_entries'), 'aal1')).rows.length, 0);
  for (const role of ['anon', 'service_role']) await fails(as(role, () => pg.query('select * from public.cash_entries')), RLS);
  await o('delete from public.cash_entries where id=$1 returning id', [id]);
  assert.deepEqual((await pg.query("select action from public.audit_logs where entity_id=$1 order by created_at", [id])).rows.map(r => r.action), ['CREATE', 'UPDATE', 'DELETE']);
});

const today = await one("select (now() at time zone 'Asia/Jakarta')::date::text");
const day = n => new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10);
const product = (slug, values = {}) => { const v = { slug, name: 'Buku Contoh', tagline: 'Isi nilai, rekap jadi.', price: 39000, receives: 'Satu berkas', ...values }; const k = Object.keys(v); return o(`insert into public.store_products(workspace_id,${k.join(',')}) values ($1,${k.map((_, i) => `$${i + 2}`).join(',')}) returning id`, [ws, ...Object.values(v)]); };
const shop = () => s('select public.get_public_products()');

test('a product is public only after publishing, and a promo runs by date', async () => {
  const id = await product('satu', { promo_price: 29000, promo_from: day(0), promo_until: day(0), buy_url: 'https://lynk.id/musa_abdl/abc' });
  assert.deepEqual(await shop(), []);
  await o('update public.store_products set is_published=true where id=$1 returning id', [id]);
  assert.equal(Number((await shop())[0].promo_price), 29000);
  assert.ok(!JSON.stringify(await shop()).includes(ws));
  await o('update public.store_products set promo_from=$2, promo_until=$3 where id=$1 returning id', [id, day(-5), day(-1)]);
  assert.equal((await shop())[0].promo_price, null); assert.equal((await shop())[0].promo_until, null);
  await o('update public.store_products set promo_from=$2, promo_until=$3 where id=$1 returning id', [id, day(1), day(5)]);
  assert.equal((await shop())[0].promo_price, null);
  await o('update public.store_products set promo_from=null, promo_until=null where id=$1 returning id', [id]);
  assert.equal(Number((await shop())[0].promo_price), 29000); assert.equal((await shop())[0].promo_until, null);
  assert.equal(await o('update public.store_products set slug=$2 where id=$1 returning slug', [id, 'lain']), 'satu');
});

test('invalid products are refused', async () => {
  await fails(product('a b'), /slug/); await fails(product('dua', { price: 0 }), /price/);
  await fails(product('dua', { promo_price: 39000, promo_until: day(3) }), /promo/); await fails(product('dua', { promo_from: day(0) }), /promo/); await fails(product('dua', { cover_path: '../x.webp' }), /cover_path/);
  for (const url of ['https://contoh.id/x', 'http://lynk.id/x', 'https://lynk.id.jahat.id/x', 'javascript:alert(1)']) await fails(product('dua', { buy_url: url }), /buy_url/);
  await fails(product('dua', { sample_url: 'javascript:alert(1)' }), /sample_url/);
  await fails(as('anon', () => pg.query('select public.get_public_products()')), RLS);
  await fails(as('service_role', () => pg.query('select * from public.store_products')), RLS);
});

test('a work without an address cannot be called free', async () => {
  const add = (url, free) => o('insert into public.portfolio_items(workspace_id,title,category,summary,live_url,is_free) values ($1,$2,$3,$4,$5,$6) returning is_free', [ws, 'Karya', 'website', 'Cerita', url, free]);
  assert.equal(await add('https://x.test', true), true);
  await fails(add(null, true), /free/);
});
