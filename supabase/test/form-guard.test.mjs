import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { VAULT } from './vault.mjs';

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
  create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb, created_at timestamptz default now());
  alter table storage.objects enable row level security; grant usage on schema storage to anon, authenticated; grant all on storage.objects to anon, authenticated; grant usage on schema public, auth to anon, authenticated, service_role;
  create table auth.users(id uuid primary key);
  create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status text);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb; $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid; $$;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  insert into auth.users values ('${owner}');
`);
await pg.exec(VAULT);
const files = readdirSync(dir).filter(name => name.endsWith('.sql')).sort();
const OLD = 'qwertyuiopasdfgh';
for (const file of files) {
  // A mailbox from before, with its password in the open.
  if (file.includes('form_guard_mail_vault')) await pg.query("insert into private.mail_accounts(workspace_id,address,secret) values ($1,'toko@contoh.test',$2)", [ws, OLD]);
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

const ROLE = 'authenti' + 'cated';

let n = 0;
const id = () => { n += 1; return `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`; };
const enter = (form, network, proven = true, submission = id()) => s('select public.enter_form($1,$2,$3,$4)', [form, submission, network, proven]);
const demo = async (email, proven = true) => {
  const submission = id(), phone = `62812${String(n).padStart(8, '0')}`;
  assert.equal(await enter('DEMO', `net-${n}`, proven, submission), 'OK');
  return (await s("select public.create_demo($1,'AUTO','W-5','Dapur Bu Sari','Klaten',null,$2,$3,null,null,false,$4)", [submission, phone, email, `net-${n}`])).token;
};
const mail = token => s('select public.line_up_demo_mail($1)', [token]);
const clear = () => pg.exec('delete from public.demos; delete from public.client_mails; delete from private.form_tries');

test('the password moves to the vault and no plain copy stays', async () => {
  assert.equal(await one("select count(*)::int from information_schema.columns where table_schema='private' and table_name='mail_accounts' and column_name='secret'"), 0);
  assert.equal(await one('select count(*)::int from private.mail_accounts a join vault.decrypted_secrets v on v.id = a.secret_id where v.decrypted_secret = $1', [OLD]), 1);
  assert.ok(!JSON.stringify((await pg.query('select * from private.mail_accounts')).rows).includes(OLD));
  const { id: letter } = await o("select public.line_up_client_mail('TEST', null)");
  const job = await s('select public.take_client_mail($1)', [letter]);
  assert.deepEqual(job.account, { address: 'toko@contoh.test', secret: OLD });
});

test('a new password replaces the one in the vault; switching off removes it', async () => {
  await o("select public.save_mail_account('toko@contoh.test','abcd efgh ijkl mnop')");
  assert.deepEqual((await pg.query('select decrypted_secret from vault.decrypted_secrets')).rows, [{ decrypted_secret: 'abcdefghijklmnop' }]);
  await fails(o("select public.save_mail_account('bukan alamat','bbbbbbbbbbbbbbbb')"), /23514/);
  assert.equal(await one('select decrypted_secret from vault.decrypted_secrets'), 'abcdefghijklmnop', 'a refused change leaves the old one');
  await o('select public.remove_mail_account()');
  assert.equal(await one('select count(*)::int from vault.secrets'), 0);
  await o("select public.save_mail_account('toko@contoh.test','abcdefghijklmnop')");
});

test('each network has its own share, and it does not touch others', async () => {
  await clear();
  for (const [form, most] of [['INBOUND', 15], ['PURCHASE', 10], ['DEMO', 10], ['INVITATION', 6], ['FEEDBACK', 5], ['REVIEW', 3]]) {
    for (let i = 0; i < most; i += 1) assert.equal(await enter(form, 'same'), 'OK', `${form} ${i}`);
    assert.equal(await enter(form, 'same'), 'NETWORK'); assert.equal(await enter(form, 'other'), 'OK');
  }
  await pg.exec("update private.form_tries set created_at = created_at - interval '25 hours'");
  assert.equal(await enter('REVIEW', 'same'), 'OK', 'a new day');
});

test('without the robot check only a few get in, and they take no places of others', async () => {
  await clear();
  for (let i = 0; i < 3; i += 1) assert.equal(await enter('DEMO', 'one', false), 'OK');
  assert.equal(await enter('DEMO', 'one', false), 'UNPROVEN'); assert.equal(await enter('DEMO', 'one'), 'OK', 'the same network, with the check');
  for (let i = 0; i < 7; i += 1) assert.equal(await enter('DEMO', `n${i}`, false), 'OK');
  assert.equal(await enter('DEMO', 'late', false), 'UNPROVEN'); assert.equal(await enter('DEMO', 'late'), 'OK'); assert.equal(await enter('INBOUND', 'late', false), 'OK', 'every form has its own');
});

test('sending the same form again costs nothing', async () => {
  await clear();
  const same = id();
  for (let i = 0; i < 12; i += 1) assert.equal(await enter('REVIEW', 'x', true, same), 'OK');
  assert.equal(await one('select count(*)::int from private.form_tries'), 1);
});

test('the network code is wiped after two days', async () => {
  await clear();
  await enter('REVIEW', 'old'); await pg.exec("update private.form_tries set created_at = now() - interval '49 hours'"); await enter('REVIEW', 'new');
  assert.deepEqual((await pg.query('select network from private.form_tries order by created_at')).rows.map(r => r.network), [null, 'new']);
});

test('thirty automatic emails a day, three to one address, none without the robot check', async () => {
  await clear();
  assert.equal(await mail(await demo('polos@contoh.test', false)), null);
  // Three to one address: the fourth comes with other details, as a pest would do it.
  for (let i = 0; i < 3; i += 1) assert.ok(await mail(await demo(`korban@contoh.test`)));
  await pg.exec("update public.demos set email = 'lama@contoh.test' where email = 'korban@contoh.test'");
  assert.equal(await mail(await demo('korban@contoh.test')), null);
  for (let i = 0; i < 27; i += 1) assert.ok(await mail(await demo(`orang${i}@contoh.test`)), String(i));
  const last = await demo('terakhir@contoh.test'); assert.equal(await mail(last), null, 'the demo is made, the email is not sent');
  // The owner can still send it himself, and his own letters are not counted.
  assert.equal((await o("select public.line_up_client_mail('DEMO',$1)", [await one('select id from public.demos where token=$1', [last])])).status, 'READY');
  assert.equal((await o("select public.line_up_client_mail('TEST', null)")).status, 'READY');
});

test('nobody else reaches it', async () => {
  for (const role of ['anon', ROLE]) for (const sql of ["select public.enter_form('DEMO',gen_random_uuid(),'x',true)", 'select * from private.form_tries', 'select * from private.mail_accounts']) await fails(as(role, () => pg.query(sql)), /permission denied/);
  await fails(s('select count(*) from private.form_tries'), /permission denied/);
  await fails(enter('LAIN', 'x'), /22023/); await fails(enter('DEMO', ' '), /22023/);
});
