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

const K = 'B' + 'a'.repeat(86), P = 'c'.repeat(43), A = 'd'.repeat(22);
const save = n => o('select public.save_push_device($1,$2,$3,$4)', [`https://fcm.googleapis.com/fcm/send/${n}`, K, A, 'Laptop']);

test('the first keys stay, and only the owner sees them', async () => {
  assert.equal(await o('select public.ensure_push_keys(null,null)'), null);
  assert.equal(await s('select public.get_push_targets()'), null);
  assert.equal(await o('select public.ensure_push_keys($1,$2)', [K, P]), K);
  assert.equal(await o('select public.ensure_push_keys($1,$2)', ['B' + 'z'.repeat(86), P]), K);
  await fails(as('authenticated', () => one('select public.get_my_push_targets()'), 'aal1'), /42501|OWNER/);
  await fails(as('anon', () => one('select public.get_push_targets()')), /permission denied/);
  await fails(as('authenticated', () => one('select public.get_push_targets()')), /permission denied/);
  await fails(as('authenticated', () => one('select private_key from private.push_keys')), /permission denied/);
});

test('devices are kept once, at most ten, and forgotten when gone', async () => {
  const id = await save('a'); assert.equal(await save('a'), id);
  assert.equal((await s('select public.get_push_targets()')).devices.length, 1);
  assert.deepEqual((await o('select public.get_my_push_targets()')).keys, { public_key: K, private_key: P });
  for (let n = 0; n < 12; n += 1) await save(n);
  assert.equal((await s('select public.get_push_targets()')).devices.length, 10);
  await s('select public.forget_push_device($1)', ['https://fcm.googleapis.com/fcm/send/11']);
  assert.equal((await s('select public.get_push_targets()')).devices.length, 9);
  assert.equal(await o('select count(*)::int from public.push_devices'), 9);
  await fails(o("insert into public.push_devices(workspace_id,endpoint,p256dh,auth,label) values($1,'https://x','a','b','cc')", [ws]), /permission denied/);
  await fails(o('select public.save_push_device($1,$2,$3,$4)', ['http://x', K, A, 'Laptop']), /push_devices_endpoint/);
});
