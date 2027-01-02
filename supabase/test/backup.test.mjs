import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { VAULT } from './vault.mjs';

// Isolated PostgreSQL (WASM) with every real migration; not a remote test. Two databases: the one that is backed up, and an empty one it is put back into.
const dir = new URL('../migrations/', import.meta.url);
const owner = '11111111-1111-4111-8111-111111111111', ws = '33333333-3333-4333-8333-333333333333';
const NEW_PROJECT = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema storage;
  create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb);
  alter table storage.objects enable row level security; grant usage on schema storage to anon, authenticated; grant all on storage.objects to anon, authenticated; grant usage on schema public, auth to anon, authenticated, service_role;
  create table auth.users(instance_id uuid, id uuid primary key, aud text, role text, email text, email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz, confirmation_token text, recovery_token text, email_change_token_new text, email_change text);
  create table auth.identities(id uuid primary key default gen_random_uuid(), provider_id text, user_id uuid references auth.users(id), identity_data jsonb, provider text, created_at timestamptz, updated_at timestamptz);
  create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status text);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb; $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid; $$;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`;
const pg = new PGlite();
await pg.exec(`${NEW_PROJECT} insert into auth.users(id,email) values ('${owner}','pemilik@contoh.test');
  create schema supabase_migrations; create table supabase_migrations.schema_migrations(version text primary key, statements text[], name text);`);
await pg.exec(VAULT);
for (const file of readdirSync(dir).filter((name) => name.endsWith('.sql')).sort()) {
  if (file.includes('invoices_payments_gateway')) await pg.exec(`
    insert into public.workspaces(id,name,slug) values ('${ws}','T','t');
    insert into public.user_profiles(workspace_id,auth_user_id,name,email) values ('${ws}','${owner}','T','pemilik@contoh.test');
    insert into public.number_sequences(workspace_id,sequence_key,prefix,padding,next_value) values ('${ws}','QUOTATION','QT-',4,1);
    insert into auth.mfa_factors(user_id,status) values ('${owner}','verified');`);
  const text = readFileSync(new URL(file, dir), 'utf8');
  await pg.exec(text);
  await pg.query('insert into supabase_migrations.schema_migrations values ($1,$2,$3)', [file.slice(0, 14), [text], file.slice(15, -4)]);
}
async function as(role, run) {
  await pg.exec(`set role ${role}`);
  await pg.query("select set_config('request.jwt.claims',$1,false)", [role === 'authenticated' ? JSON.stringify({ sub: owner, aal: 'aal2' }) : '']);
  try { return await run(); } finally { await pg.exec('reset role'); await pg.query("select set_config('request.jwt.claims','',false)"); }
}
const one = async (sql, params = [], db = pg) => Object.values((await db.query(sql, params)).rows[0] ?? {})[0];
const s = (sql, params) => as('service_role', () => one(sql, params));
// As text, the way it travels: JavaScript would round large numbers and drop the last zeros.
const takeText = (db) => (db ? one('select public.take_backup()::text', [], db) : s('select public.take_backup()::text'));
const take = async (db) => JSON.parse(await takeText(db));
const tryOut = (text) => s('select public.try_backup($1::text::jsonb)', [text]);

// Two sales, one of them paid: client, invoice, lines, payment, key, and names that are hard on quotes.
const buy = (n, name, price) => s('select public.start_purchase($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [`99999999-9999-4999-8999-${String(n).padStart(12, '0')}`, name, '+6281200000001', "Template 'Rumah' \\ makan $1 \"é\" $do$", ['W-5'], false, price, `ip${n}`, null, `beli${n}@contoh.test`]);
await buy(1, "Budi O'Neil", 20000); await buy(2, 'Siti', 99000);
const sold = await one("select id from public.purchases where buyer_name='Siti'");
await as('authenticated', () => one("select public.confirm_purchase($1,'QRIS')", [sold]));
await pg.query("insert into private.mail_accounts(workspace_id,address,secret_id) values ($1,'toko@contoh.test',vault.create_secret('abcdefghijklmnop'))", [ws]);
await pg.query('insert into private.push_keys(workspace_id,public_key,private_key) values ($1,$2,$3)', [ws, 'P'.repeat(87), 'RAHASIA'.repeat(6).slice(0, 43)]);
await pg.query(`insert into storage.objects(bucket_id,name,metadata) values ('boxqu','a b.zip','{"eTag":"\\"abc\\"","size":12,"mimetype":"application/zip"}')`);

test('the file holds every table, and none of the secrets', async () => {
  const file = await take();
  assert.equal(file.selesai, true); assert.equal(file.data['public.purchases'].length, 2); assert.equal(file.isi['public.purchases'].baris, 2);
  const tables = (await pg.query("select n.nspname||'.'||c.relname t from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind='r'")).rows.map((row) => row.t);
  assert.deepEqual([...Object.keys(file.data), ...file.tidak_ikut.filter((name) => name.includes('.'))].sort(), tables.sort());
  assert.equal(file.baris, Object.values(file.data).reduce((sum, rows) => sum + rows.length, 0));
  const text = JSON.stringify({ ...file, migrasi: null });
  assert.ok(!text.includes('abcdefghijklmnop') && !text.includes('RAHASIA') && !text.includes('encrypted_password'));
  assert.deepEqual(await s('select public.list_backup_files()'), [{ b: 'boxqu', n: 'a b.zip', e: 'abc', s: 12, t: 'application/zip', c: null }]);
});

test('a trial restore matches, leaves the real tables alone, and notices damage', async () => {
  const text = await takeText(), file = JSON.parse(text), before = file.isi;
  const good = await tryOut(text);
  assert.equal(good.status, 'OK', JSON.stringify(good)); assert.equal(good.baris, file.baris); assert.equal(good.tabel, Object.keys(file.data).length);
  assert.deepEqual((await tryOut(text.replace('"buyer_name": "Siti"', '"buyer_name": "Sita"'))).salah, ['public.purchases']);
  assert.deepEqual((await tryOut(text.replace(/"public\.clients":\[\{.*?\}\]/, '"public.clients":[]'))).salah, ['public.clients']);
  assert.equal((await tryOut(text.replace(',"selesai":true', ''))).status, 'BROKEN');
  assert.deepEqual((await take()).isi, before);
});

test('only the server may take or try a backup', async () => {
  for (const role of ['anon', 'authenticated']) for (const call of ['take_backup()', 'list_backup_files()', "try_backup('{}')", ]) await assert.rejects(as(role, () => one(`select public.${call}`)), /permission denied/);
});

const folder = mkdtempSync(join(tmpdir(), 'cadangan-'));
after(() => rmSync(folder, { recursive: true, force: true }));
test('the file brings an empty project back, and refuses one that is not empty', async () => {
  const path = join(folder, 'c.json'), text = await takeText(), file = JSON.parse(text); writeFileSync(path, text);
  const sql = execFileSync(process.execPath, [fileURLToPath(new URL('../../tools/pulihkan.mjs', import.meta.url)), path], { encoding: 'utf8', maxBuffer: 1e9 });
  const fresh = new PGlite(); await fresh.exec(NEW_PROJECT); await fresh.exec(`begin; ${sql} commit;`);
  const again = await take(fresh);
  assert.deepEqual(again.isi, file.isi); assert.deepEqual(again.data, file.data); assert.deepEqual(again.wadah, file.wadah); assert.deepEqual(again.akun, file.akun); assert.equal(again.migrasi.length, file.migrasi.length);
  // It works as before: a rule still guards it, and the next purchase gets the next number.
  await assert.rejects(fresh.query('update public.invoices set discount=0'), /immutable/);
  assert.equal((await one("select public.start_purchase('99999999-9999-4999-8999-000000000009','Tono','+6281200000002','Template lagi',array['W-7'],false,20000,'ip',null,'t@contoh.test')", [], fresh)).number, 3);
  await assert.rejects(pg.exec(`begin; ${sql}`), /not empty/); await pg.exec('rollback');
});
