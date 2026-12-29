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

const set = (code, price, promo = null, from = null, until = null) => o('insert into public.price_list(workspace_id,code,price,promo_price,promo_from,promo_until) values($1,$2,$3,$4,$5,$6) on conflict (workspace_id,code) do update set price=excluded.price, promo_price=excluded.promo_price, promo_from=excluded.promo_from, promo_until=excluded.promo_until returning code', [ws, code, price, promo, from, until]);
const day = (shift) => one("select (((now() at time zone 'Asia/Jakarta')::date) + $1::int)::text", [shift]);
const shown = async (code) => (await s('select public.get_public_prices()')).find((row) => row.code === code);

test('a price and its promo reach the site only on the right days', async () => {
  await set('W-15', 75000);
  assert.deepEqual(await shown('W-15'), { code: 'W-15', price: 75000, promo_price: null, promo_until: null });
  const today = await day(0), later = await day(3), before = await day(-3), yesterday = await day(-1);
  await set('W-15', 75000, 50000, today, today); assert.equal((await shown('W-15')).promo_price, 50000);
  await set('W-15', 75000, 50000, later, null); assert.equal((await shown('W-15')).promo_price, null);
  await set('W-15', 75000, 50000, before, yesterday); assert.equal((await shown('W-15')).promo_price, null);
  await set('W-15', 75000, 50000, null, null); assert.equal((await shown('W-15')).promo_price, 50000);
  assert.ok(await one("select count(*)::int from public.audit_logs where entity_type='price_list'") >= 5);
});
test('wrong prices, promos and codes are refused', async () => {
  await fails(set('W-15', 500), /price/);
  await fails(set('W-15', 20000, 20000), /price_list_promo/);
  await fails(set('W-15', 20000, 15000, '2026-05-02', '2026-05-01'), /price_list_promo/);
  await fails(set('W-15', 20000, null, '2026-05-01', null), /price_list_promo/);
  await fails(set('semua', 20000), /code/);
});
test('only the owner with two steps can read or change the list', async () => {
  await fails(as('anon', () => one('select code from public.price_list')), /permission denied/);
  await fails(as('anon', () => one('select public.get_public_prices()')), /permission denied/);
  await fails(o('select public.get_public_prices()'), /permission denied/);
  assert.equal(await as('authenticated', () => one('select count(*)::int from public.price_list'), 'aal1'), 0);
  await o("delete from public.price_list where code='W-15'"); assert.equal(await shown('W-15'), undefined);
});
test('an ordered invitation keeps its price when a promo starts or ends', async () => {
  const save = (token, wanted) => s('select public.save_invitation($1,$2,$3,$4,$5,$6,$7,$8)', [token, token ? null : crypto.randomUUID(), 'NIKAH', 'mawar', wanted, 'ayu-bima', {}, 'ip']);
  const price = async (token) => (await s('select public.get_invitation_form($1)', [token])).price;
  const plain = await save(null, 'BASIC'); assert.equal(await price(plain.token), null);
  await set('UNDANGAN-BASIC', 20000, 12000);
  assert.equal(await price(plain.token), null);
  const cheap = await save(null, 'BASIC'); assert.equal(await price(cheap.token), 12000);
  await set('UNDANGAN-BASIC', 30000); await save(cheap.token, 'BASIC');
  assert.equal(await price(cheap.token), 12000);
  const free = await save(null, 'FREE'); assert.equal(await price(free.token), null);
  await save(free.token, 'BASIC'); assert.equal(await price(free.token), 30000);
});
