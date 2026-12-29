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

const run = (sql, params) => as('authenticated', () => pg.query(sql, params));
const add = (more = {}) => { const v = { code: 'W-5', kind: 'TEMPLATE', title: 'Rumah makan', price: 20000, file: null, on: false, ...more }; return o('insert into public.box_items(workspace_id,code,kind,title,price,file_path,file_name,file_size,is_published) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id', [ws, v.code, v.kind, v.title, v.price, v.file, v.file && 'berkas.zip', v.file && 1000, v.on]); };
const file = () => `${crypto.randomUUID()}.zip`;
const key = (codes, all = false, price = 0) => o('select public.create_box_key($1,$2,$3,$4)', ['Bu Contoh', codes, all, price]);
const open = (token, ip = 'a') => s('select public.open_box($1,$2)', [token, ip]);
const take = (token, code, ip = 'a') => s('select public.take_from_box($1,$2,$3)', [token, code, ip]);

test('the site sees published cards only, a page at a time, and can search', async () => {
  for (let i = 1; i <= 15; i += 1) await add({ code: `J-${i}`, kind: 'JURNAL', title: i === 3 ? 'Jurnal syukur' : `Jurnal ${i}`, on: true });
  await add({ code: 'J-99', kind: 'JURNAL', title: 'Belum jadi' });
  const first = await s("select public.get_box(null,'',0,12)");
  assert.equal(first.total, 15); assert.equal(first.items.length, 12); assert.equal('file_path' in first.items[0], false);
  assert.equal((await s("select public.get_box('JURNAL','',12,12)")).items.length, 3);
  assert.equal((await s("select public.get_box(null,'SYUKUR',0,12)")).items[0].code, 'J-3');
  assert.equal((await s("select public.get_box('TEMPLATE','',0,12)")).total, 0);
});
test('a key opens what was paid for and nothing else', async () => {
  const path = file();
  await add({ file: path }); await add({ code: 'W-6', file: file() }); await add({ code: 'W-7' });
  const token = await key(['W-5', 'W-7'], false, 40000);
  assert.match(token, /^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  const room = await open(token);
  assert.deepEqual(room.items.map(i => [i.code, i.ready]).sort(), [['W-5', true], ['W-7', false]]);
  assert.deepEqual(await take(token, 'W-5'), { status: 'OK', path, name: 'berkas.zip' });
  assert.equal((await take(token, 'W-6')).status, 'NOT_HERE'); assert.equal((await take(token, 'W-7')).status, 'NOT_HERE');
  assert.equal(await o('select downloads from public.box_keys where token=$1', [token]), 1);
  assert.equal(Number(await o("select sum(amount) from public.cash_entries where description like 'Kunci BoxQu%'")), 40000);
});
test('the full key also opens templates that come later, but no other kinds', async () => {
  const token = await key([], true);
  await add({ code: 'W-50', file: file() }); await add({ code: 'J-50', kind: 'JURNAL', file: file() });
  const codes = (await open(token)).items.map(i => i.code);
  assert.ok(codes.includes('W-50')); assert.ok(!codes.includes('J-50'));
});
test('a free published file needs no key, a paid or hidden one does', async () => {
  const path = file();
  await add({ code: 'A-1', kind: 'APLIKASI', price: null, on: true, file: path }); await add({ code: 'A-2', kind: 'APLIKASI', on: true, file: file() }); await add({ code: 'A-3', kind: 'APLIKASI', price: null, file: file() });
  assert.equal((await take(null, 'A-1', 'g')).path, path);
  assert.equal((await take(null, 'A-2', 'g')).status, 'NOT_HERE'); assert.equal((await take(null, 'A-3', 'g')).status, 'NOT_HERE');
  for (let i = 0; i < 29; i += 1) await take(null, 'A-1', 'g');
  assert.equal((await take(null, 'A-1', 'g')).status, 'RATE_LIMITED');
});
test('a closed key and a wrong key stay shut, and guessing is slowed down', async () => {
  const token = await key(['W-5']);
  await as('authenticated', () => pg.query('update public.box_keys set is_closed=true where token=$1', [token]));
  assert.equal((await open(token, 'b')).status, 'UNKNOWN');
  for (let i = 0; i < 14; i += 1) assert.equal((await open('2222-2222-2222', 'b')).status, 'UNKNOWN');
  assert.equal((await open('2222-2222-2222', 'b')).status, 'RATE_LIMITED');
  assert.equal((await open(await key(['W-5']), 'c')).status, 'OK');
});
test('only the owner with the second step gets in', async () => {
  await fails(key([]), /box_keys_opens_something/);
  await fails(as('authenticated', () => pg.query("select public.create_box_key('Bu X',array['W-5'],false,0)"), 'aal1'), /Not allowed/);
  assert.equal((await as('authenticated', () => pg.query('select * from public.box_keys'), 'aal1')).rows.length, 0);
  await fails(as('anon', () => pg.query('select * from public.box_items')), /permission denied/);
  await fails(as('anon', () => pg.query("select public.open_box('2222-2222-2222','x')")), /permission denied/);
  await fails(as('authenticated', () => pg.query("update public.box_keys set token='2222-2222-2222'")), /permission denied/);
});
