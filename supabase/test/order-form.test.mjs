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
  create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]); create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb, created_at timestamptz default now()); alter table storage.objects enable row level security; create schema auth; grant usage on schema public, auth to anon, authenticated, service_role;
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

let n = 0;
const send = async (message = 'Kebutuhan: Pembuatan website\n\nSaya mau situs untuk katering rumahan.', service = 'website') => {
  n += 1;
  const id = `99999999-9999-4999-8999-${String(n).padStart(12, '0')}`;
  assert.equal(await s("select public.submit_website_inbound_request($1,'Bu Rahasia','081200000000','','','1 juta',$2,$3,$4)", [id, message, service, `ip${n}`]), 'ACCEPTED');
  const token = await s('select public.get_request_tracking($1)', [id]);
  return { id, token, request: await one('select id from public.inbound_requests where tracking_token=$1', [token]) };
};
const form = (token) => s('select public.get_order_form($1)', [token]);
const submit = (token, answers, service = 'website', by = 'none') => s('select public.submit_order_form($1,$2,$3::jsonb,$4,$5)', [token, service, JSON.stringify(answers), by, '2026-12-28']);
const story = 'Saya mau situs untuk katering rumahan.';

test('the complete form fills the design sheet and keeps what the owner changed', async () => {
  const { token, request } = await send();
  let seen = await form(token);
  assert.deepEqual([seen.state, seen.service, seen.answers, seen.files], ['OPEN', 'website', { story, budget: '1 juta' }, []]);
  assert.ok(!JSON.stringify(seen).includes('Rahasia') && !JSON.stringify(seen).includes('0812'));
  assert.equal(await submit(token, { story, goal: 'Pesanan masuk lewat situs', pages: 'Beranda\nMenu', later: '  ' }), 'NEW');
  assert.equal(await submit(token, { story, goal: 'Pesanan masuk lewat situs', pages: 'Beranda\nMenu' }), 'SAME');
  const brief = await o('select to_jsonb(b) from public.briefs b where inbound_request_id=$1', [request]);
  assert.deepEqual([brief.title, brief.status, brief.answers.pages, brief.answers.later], ['Website Bu Rahasia', 'NEW', 'Beranda\nMenu', undefined]);
  await run("update public.briefs set answers = answers || '{\"goal\":\"Tujuan versi pemilik\",\"doubts\":\"ragu soal ongkir\"}' where id=$1", [brief.id]);
  assert.equal(await submit(token, { story, goal: 'Tujuan baru klien', pages: 'Beranda', users: 'Ibu-ibu' }), 'UPDATED');
  const after = await o('select to_jsonb(b) from public.briefs b where id=$1', [brief.id]);
  assert.deepEqual(after.answers, { story, goal: 'Tujuan versi pemilik', doubts: 'ragu soal ongkir', pages: 'Beranda', users: 'Ibu-ibu' });
  assert.equal(after.client_form.answers.goal, 'Tujuan baru klien');
  seen = await form(token);
  assert.equal(seen.answers.goal, 'Tujuan baru klien');
  assert.ok(!JSON.stringify(seen).includes('ragu'));
  await run("update public.briefs set status='DISCUSS' where id=$1", [brief.id]);
  assert.equal(await submit(token, { story, goal: 'Terlambat' }), 'LOCKED');
  assert.equal((await form(token)).state, 'LOCKED');
  assert.equal(await one('select count(*)::int from public.briefs where inbound_request_id=$1', [request]), 1);
});

test('a sheet the owner started from the message still accepts the first form', async () => {
  const { token, request } = await send();
  const message = await one('select message from public.inbound_requests where id=$1', [request]);
  await run("insert into public.briefs(workspace_id,title,service,status,inbound_request_id,answers) values ($1,'Judulku','website','DISCUSS',$2,$3)", [ws, request, JSON.stringify({ story: message, must: 'Tombol pesan' })]);
  assert.equal(await submit(token, { story: 'Cerita yang lebih lengkap.', must: 'Keranjang' }, 'kasir'), 'NEW');
  const brief = await o('select to_jsonb(b) from public.briefs b where inbound_request_id=$1', [request]);
  assert.deepEqual([brief.title, brief.service, brief.answers.story, brief.answers.must], ['Judulku', 'kasir', 'Cerita yang lebih lengkap.', 'Tombol pesan']);
});

test('a sure client starts without a story; closed orders and bad input are refused', async () => {
  const { id, token, request } = await send('Kebutuhan: Pembuatan website\n\nSudah yakin mau pesan. Formulir lengkapnya menyusul.');
  assert.equal(await s('select public.mark_sure_request($1)', [id]), token);
  assert.equal((await form(token)).answers.story, undefined);
  assert.equal(await form('0'.repeat(64)), null);
  assert.equal(await submit('0'.repeat(64), { story }), 'UNKNOWN');
  await fails(submit(token, { story: 'pendek' }), /22023|Invalid/);
  await fails(submit(token, { story, doubts: 'x' }), /22023|Invalid/);
  await fails(submit(token, { story, goal: 5 }), /22023|Invalid/);
  await fails(submit(token, { story }, 'lain'), /22023|Invalid/);
  await o("update public.inbound_requests set status='REJECTED' where id=$1 returning id", [request]);
  assert.equal(await submit(token, { story }), 'CLOSED');
});

test('files: five at most, own folder, owner only', async () => {
  const { token, request } = await send();
  const other = await send();
  const upload = () => s('select public.get_order_upload($1)', [token]);
  assert.deepEqual(await upload(), { folder: request, state: 'OPEN' });
  for (let i = 0; i < 5; i += 1) await pg.query("insert into storage.objects(bucket_id,name,metadata) values ('berkas-klien',$1,'{\"size\":1200}')", [`${request}/a${i}-logo.png`]);
  assert.equal((await upload()).state, 'FULL');
  assert.equal((await form(token)).files.length, 5);
  assert.equal((await form(other.token)).files.length, 0);
  await pg.exec('grant usage on schema storage to authenticated; grant select on storage.objects to authenticated');
  assert.equal(await o('select count(*)::int from storage.objects'), 5);
  assert.equal(await as('authenticated', () => one('select count(*)::int from storage.objects'), 'aal1'), 0);
  assert.equal(await one("select public from storage.buckets where id='berkas-klien'"), false);
});

test('visitors and the control app cannot call the form functions directly', async () => {
  for (const role of ['anon', 'authenticated']) for (const call of ["public.get_order_form('x')", "public.get_order_upload('x')", "public.submit_order_form('x','website','{}','none','2026-12-28')", "public.mark_sure_request('99999999-9999-4999-8999-999999999999')"]) await fails(as(role, () => one(`select ${call}`)), /42501|permission/);
  await fails(run("update public.briefs set client_form='{}'"), /42501|permission/);
});

test('an order from WhatsApp makes the same two records, once, and only when written by the database owner', async () => {
  const record = (input) => one('select private.record_whatsapp_order($1::jsonb)', [JSON.stringify(input)]);
  const order = { name: 'Bu Rahasia', phone: '0812 0000-0777', company: 'Katering Uji', service: 'website', answers: { story, goal: 'pesan lebih cepat', budget: 'Rp500 ribu', later: '' } };
  const first = await record(order);
  assert.equal(first.status, 'NEW');
  const { rows: [saved] } = await pg.query('select r.source, r.status, r.sender_phone, b.title, b.answers, b.client_form, b.status as brief from public.inbound_requests r join public.briefs b on b.inbound_request_id=r.id where r.tracking_token=$1', [first.token]);
  assert.deepEqual(saved, { source: 'WHATSAPP', status: 'NEW', sender_phone: '+6281200000777', title: 'Website Katering Uji', answers: { story, goal: 'pesan lebih cepat', budget: 'Rp500 ribu' }, client_form: null, brief: 'NEW' });
  assert.deepEqual(await record(order), { status: 'ALREADY', number: first.number, token: first.token });
  // The client can still open the form behind the link, and agree to the terms there.
  assert.equal((await form(first.token)).state, 'OPEN');
  const agreed = await record({ ...order, terms: '2026-12-28', answers: { ...order.answers, story: 'Mau satu situs lagi untuk cabang kedua.' } });
  assert.deepEqual(agreed.others.map((item) => item.number), [first.number]);
  assert.equal(await one('select client_form->>\'terms\' from public.briefs where number=$1', [agreed.number]), '2026-12-28');
  await fails(record({ ...order, phone: '123' }), /22023|valid/);
  await fails(record({ ...order, answers: { story: 'x' } }), /22023|valid/);
  for (const role of ['anon', 'authenticated', 'service_role']) await fails(as(role, () => one("select private.record_whatsapp_order('{}')")), /42501|permission/);
});
