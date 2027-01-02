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

const mails = async () => (await pg.query('select kind, status, to_email, problem from public.client_mails order by created_at, kind')).rows;
const due = () => o('select public.due_client_mails()');
const take = id => s('select public.take_client_mail($1)', [id]);
const ROLE = 'authenti' + 'cated';
await pg.query("update public.clients set email='toko@example.test', phone='+6281200000001' where id=$1", [client]);


const IP = 'a'.repeat(64);
let n = 0;
const make = (over = {}) => { n += 1; const d = { submission: `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`, kind: 'AUTO', model: 'W-5', business: 'Dapur Bu Sari', town: 'Klaten', headline: null, phone: '+6281200000001', email: 'sari@contoh.test', story: null, refs: null, show: false, ip: IP, ...over };
  return s('select public.create_demo($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)', [d.submission, d.kind, d.model, d.business, d.town, d.headline, d.phone, d.email, d.story, d.refs, d.show, d.ip]); };
const get = token => s('select public.get_demo($1)', [token]);
const row = token => pg.query('select * from public.demos where token=$1', [token]).then(r => r.rows[0]);

test('a demo is ready at once and open for three months', async () => {
  const made = await make({ submission: 'bbbbbbbb-0000-4000-8000-000000000001' });
  assert.equal(made.status, 'OK'); assert.equal(made.is_new, true); assert.match(made.token, /^[0-9a-f]{64}$/);
  assert.equal((await make({ submission: 'bbbbbbbb-0000-4000-8000-000000000001' })).is_new, false);
  const demo = await get(made.token);
  assert.equal(demo.state, 'READY'); assert.equal(demo.business, 'Dapur Bu Sari'); assert.equal('email' in demo, false);
  const days = (new Date(demo.until) - Date.now()) / 864e5; assert.ok(days > 88 && days < 93, String(days));
  await s('select public.count_demo_visit($1)', [made.token]); assert.equal((await row(made.token)).visits, 1);
  await pg.query("update public.demos set expires_at = now() - interval '1 minute' where token=$1", [made.token]);
  assert.deepEqual(await get(made.token), { state: 'ENDED', business: 'Dapur Bu Sari', model: 'W-5' });
  assert.equal(await get('f'.repeat(64)), null);
});

test('three per person in thirty days, by address or by number; other people are not counted', async () => {
  await pg.exec('delete from public.demos');
  for (let i = 0; i < 2; i += 1) assert.equal((await make()).status, 'OK');
  assert.equal((await make({ email: 'lain@contoh.test' })).status, 'OK');
  const full = await make(); assert.equal(full.status, 'LIMIT'); assert.ok((new Date(full.again) - Date.now()) / 864e5 > 29);
  assert.equal((await make({ email: 'SARI@contoh.test', phone: '+6281200000009' })).status, 'OK', 'only two of them carry this address');
  assert.equal((await make({ email: 'SARI@contoh.test', phone: '+6281200000008' })).status, 'LIMIT');
  for (let i = 0; i < 3; i += 1) assert.equal((await make({ email: 'budi@contoh.test', phone: '+6281200000002' })).status, 'OK');
  await pg.exec("update public.demos set created_at = created_at - interval '31 days'");
  assert.equal((await make()).status, 'OK', 'a new month');
});

test('one network cannot flood it', async () => {
  await pg.exec('delete from public.demos');
  for (let i = 0; i < 20; i += 1) assert.equal((await make({ email: `a${i}@contoh.test`, phone: `+62812000001${String(i).padStart(2, '0')}` })).status, 'OK');
  assert.equal((await make({ email: 'z@contoh.test', phone: '+6281200000777' })).status, 'RATE_LIMITED');
  assert.equal((await make({ email: 'z@contoh.test', phone: '+6281200000777', ip: 'b'.repeat(64) })).status, 'OK');
});

test('a demo made by hand waits, takes pictures, and opens when it is ready', async () => {
  await pg.exec('delete from public.demos');
  await fails(make({ kind: 'CUSTOM', model: null, story: 'pendek' }), /story/);
  const { token } = await make({ kind: 'CUSTOM', model: null, story: 'Toko tanaman hias, mau tampil hijau dan tenang.', refs: 'https://contoh.test/taman' });
  const demo = await row(token); assert.equal(demo.status, 'WAITING'); assert.equal(demo.expires_at, null);
  assert.deepEqual(await s('select public.get_demo_upload($1)', [token]), { folder: demo.id, state: 'OPEN' });
  for (let i = 0; i < 5; i += 1) await pg.query("insert into storage.objects(bucket_id,name,metadata) values ('berkas-klien',$1,'{\"size\":10}')", [`${demo.id}/${i}.webp`]);
  assert.equal((await s('select public.get_demo_upload($1)', [token])).state, 'FULL'); assert.equal((await get(token)).files.length, 5);
  assert.equal(await o("select public.finish_demo($1,'','')", [demo.id]), 'EMPTY');
  const html = `<!doctype html><title>x</title>${'a'.repeat(300)}`;
  assert.equal(await o('select public.finish_demo($1,null,$2)', [demo.id, html]), 'OK');
  const ready = await get(token); assert.equal(ready.state, 'READY'); assert.equal(ready.has_page, true); assert.equal(await s('select public.get_demo_page($1)', [token]), html);
  assert.equal((await s('select public.get_demo_upload($1)', [token])).state, 'CLOSED');
  const auto = await row((await make()).token); assert.equal(await o("select public.finish_demo($1,'W-6',null)", [auto.id]), 'AUTOMATIC');
});

test('liking it is told once, and the choice may change', async () => {
  await pg.exec('delete from public.demos');
  const { token } = await make();
  assert.equal((await s("select public.choose_demo($1,'FREE')", [token])).is_new, true);
  assert.equal((await s("select public.choose_demo($1,'FREE')", [token])).is_new, false);
  await o("select public.set_demo($1,'HANDLED')", [(await row(token)).id]); assert.ok((await row(token)).handled_at);
  assert.equal((await s("select public.choose_demo($1,'PAID')", [token])).is_new, true); assert.equal((await row(token)).handled_at, null);
  const id = (await row(token)).id;
  assert.equal(await o("select public.set_demo($1,'CLOSE')", [id]), 'OK'); assert.equal((await get(token)).state, 'ENDED');
  assert.equal(await s("select public.choose_demo($1,'FREE')", [token]), null);
  assert.equal(await o("select public.set_demo($1,'EXTEND')", [id]), 'OK'); assert.equal((await get(token)).state, 'READY');
});

test('the public row never shows a real name without permission', async () => {
  await pg.exec('delete from public.demos');
  const no = await row((await make()).token), yes = await row((await make({ show: true })).token);
  assert.equal(await o("select public.show_demo($1,'dapur bu sari')", [no.id]), 'NO_PERMISSION');
  assert.equal(await o("select public.show_demo($1,'Warung Contoh')", [no.id]), 'OK');
  assert.equal(await o("select public.show_demo($1,'Dapur Bu Sari')", [yes.id]), 'OK');
  const shown = await s('select public.get_shown_demos()'); assert.equal(shown.length, 2);
  assert.ok(!JSON.stringify(shown).match(/token|phone|email|62812/)); assert.deepEqual(shown.map(d => d.own_name).sort(), [false, true]);
  await o('select public.show_demo($1,null)', [no.id]); assert.equal((await s('select public.get_shown_demos()')).length, 1);
  const hand = await row((await make({ kind: 'CUSTOM', model: null, story: 'Cerita yang cukup panjang untuk ini.', email: 'h@contoh.test', phone: '+6281200000055' })).token);
  assert.equal(await o("select public.show_demo($1,'Contoh')", [hand.id]), 'EMPTY');
  await o("select public.finish_demo($1,null,$2)", [hand.id, '<!doctype html>'.padEnd(300, 'x')]); assert.equal(await o("select public.show_demo($1,'Contoh')", [hand.id]), 'NO_PERMISSION');
});

test('the link goes out by email once, and only when the mailbox is on', async () => {
  await pg.exec('delete from public.demos');
  const { token } = await make(); const id = (await row(token)).id;
  assert.equal(await s('select public.line_up_demo_mail($1)', [token]), null);
  await o("select public.save_mail_account('toko@contoh.test','abcdabcdabcdabcd')");
  const { submission_id } = await row(token);
  await s("select public.enter_form('DEMO',$1,'aa',false)", [submission_id]); assert.equal(await s('select public.line_up_demo_mail($1)', [token]), null, 'not without the robot check');
  await s("select public.enter_form('DEMO',$1,'aa',true)", [submission_id]);
  const mail = await s('select public.line_up_demo_mail($1)', [token]); assert.ok(mail); assert.equal(await s('select public.line_up_demo_mail($1)', [token]), null);
  const job = await take(mail); assert.equal(job.kind, 'DEMO'); assert.equal(job.to, 'sari@contoh.test'); assert.equal(job.data.token, token); assert.equal(job.data.custom, false);
  await s('select public.finish_client_mail($1,null)', [mail]); assert.equal(await take(mail), null);
  assert.equal((await o("select public.line_up_client_mail('DEMO',$1)", [id])).status, 'READY');
  assert.equal(await o('select public.delete_demo($1)', [id]), 'OK'); assert.equal((await mails()).length, 0);
});

test('old demos nobody wanted are cleaned up; liked and shown ones stay', async () => {
  await pg.exec('delete from public.demos');
  const a = await row((await make({ show: true })).token), b = await row((await make()).token), c = await row((await make()).token);
  await o("select public.show_demo($1,'Dapur Bu Sari')", [a.id]); await s("select public.choose_demo($1,'FREE')", [b.token]);
  await pg.exec("update public.demos set created_at = now() - interval '5 months', expires_at = now() - interval '2 months'");
  await make(); const left = (await pg.query('select id from public.demos')).rows.map(r => r.id);
  assert.ok(left.includes(a.id) && left.includes(b.id) && !left.includes(c.id));
});

test('visitors and half-signed-in sessions reach nothing', async () => {
  const id = (await row((await make({ email: 'q@contoh.test', phone: '+6281200000099' })).token)).id;
  await fails(as('anon', () => pg.query('select * from public.demos')), /permission denied/);
  await fails(as('anon', () => pg.query("select public.get_demo('x')")), /permission denied/);
  await fails(o("select public.get_demo('x')"), /permission denied/);
  await fails(s("select public.set_demo($1,'CLOSE')", [id]), /permission denied/);
  await fails(as(ROLE, () => pg.query('delete from public.demos')), /permission denied/);
  assert.equal((await as(ROLE, () => pg.query('select id from public.demos'), 'aal1')).rows.length, 0);
  await fails(as(ROLE, () => pg.query("select public.set_demo($1,'CLOSE')", [id]), 'aal1'), /./);
});
