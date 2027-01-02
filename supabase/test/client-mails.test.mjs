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

let q = 0;
/** An agreed quotation of 800.000 in two lines. */
async function agreed(practice = false) {
  q += 1;
  const made = await o('select public.create_quotation_draft($1,null)', [client]), version = made.initialVersion.id;
  if (practice) await o("select public.mark_practice('quotation',$1,true)", [made.quotation.id]);
  await as(ROLE, () => pg.query("insert into public.quotation_items(quotation_version_id,description,quantity,unit,unit_price,sort_order) values ($1,'Website profil',1,'paket',750000,0),($1,'Tambah satu halaman',1,'halaman',50000,1)", [version]));
  await o('select public.issue_quotation_version($1)', [version]);
  return version;
}
const project = version => o("select public.create_project($1,$2,$3,null,'2027-01-05','2027-01-19',array['Kerja'])", [client, version, 'Website Katering ' + q]);
const bill = async (version, percent) => { const id = await o("select public.create_invoice_from_quotation($1,$2,'2099-01-01')", [version, percent]); await o('select public.issue_invoice($1)', [id]); return id; };
const pay = (id, amount) => o("select public.record_invoice_payment($1,$2,$3,'BANK_TRANSFER','2026-12-30',null)", [crypto.randomUUID(), id, amount]);
const receipt = async id => (await pg.query('select * from public.project_receipts where project_id=$1', [id])).rows[0];

test('without a mailbox there is a receipt but no email, and old work is never mailed later', async () => {
  const version = await agreed(), work = await project(version);
  assert.match(await one('select project_number from public.projects where id=$1', [work]), /^PRJ-0001$/);
  assert.deepEqual(await due(), []); assert.equal(await receipt(work), undefined);
  await pay(await bill(version, 50), 400000);
  assert.deepEqual(await due(), []);
  const sheet = await receipt(work);
  assert.equal(sheet.receipt_number, 'TT-0001'); assert.equal(sheet.sheet.total, 800000); assert.equal(sheet.sheet.paid, 400000); assert.equal(sheet.sheet.items.length, 2);
  assert.deepEqual([sheet.sheet.project.number, sheet.sheet.project.deadline, sheet.sheet.payments.length], ['PRJ-0001', '2027-01-19', 1]);
  assert.equal((await o("select public.line_up_client_mail('RECEIPT',$1)", [sheet.id])).status, 'NO_ACCOUNT');
  await fails(o("select public.save_mail_account('bukan alamat','abcdefghijklmnop')"), /23514/);
  await fails(o("select public.save_mail_account('rd@example.test','terlalu pendek')"), /23514/);
  await o("select public.save_mail_account(' RD@example.test','abcd efgh ijkl mnop')");
  assert.equal(await o('select public.get_mail_account()'), 'rd@example.test');
  assert.deepEqual(await due(), []);
  const again = await o("select public.line_up_client_mail('RECEIPT',$1)", [sheet.id]);
  assert.equal(again.status, 'READY');
  await pg.query('delete from public.client_mails');
});

test('receipt, last bill and thanks each go out once, and only the last invoice shows the whole price', async () => {
  const version = await agreed(), work = await project(version);
  const first = await bill(version, 50);
  assert.deepEqual(await due(), []); // the down payment bill itself is not an email
  assert.equal(await o('select public.get_invoice_sheet($1)', [first]), null);
  await pay(first, 400000);
  assert.equal((await due()).length, 1); assert.equal((await due()).length, 1);
  assert.deepEqual((await mails()).map(m => [m.kind, m.to_email]), [['RECEIPT', 'toko@example.test']]);
  const last = await bill(version, 50);
  const sheet = await o('select public.get_invoice_sheet($1)', [last]);
  assert.deepEqual([sheet.total, sheet.paid, sheet.payments.length, sheet.project.id], [800000, 400000, 1, work]);
  assert.deepEqual((await s('select public.get_public_invoice($1)', [await one('select public_token from public.invoices where id=$1', [last])])).project_sheet, sheet);
  await due();
  assert.deepEqual((await mails()).map(m => m.kind), ['RECEIPT', 'BILL']);
  await pay(last, 400000);
  await due(); await due();
  assert.deepEqual((await mails()).map(m => m.kind), ['RECEIPT', 'BILL', 'PAID']);
  assert.equal((await o('select public.get_invoice_sheet($1)', [last])).paid, 800000);
  assert.equal(await one('select count(*)::int from public.project_receipts where project_id=$1', [work]), 1);
});

test('one server sends one email, a failure can be sent again', async () => {
  const [id] = await due();
  const got = await take(id);
  assert.equal(got.kind, 'RECEIPT'); assert.equal(got.to, 'toko@example.test'); assert.equal(got.account.secret, 'abcdefghijklmnop'); assert.equal(got.data.number, 'TT-0002'); assert.equal(got.data.client.name, 'Toko');
  assert.equal(await take(id), null);
  await s("select public.finish_client_mail($1,'ADDRESS')", [id]);
  assert.deepEqual((await mails())[0], { kind: 'RECEIPT', status: 'FAILED', to_email: 'toko@example.test', problem: 'ADDRESS' });
  assert.ok(!(await due()).includes(id));
  await pg.query("update public.clients set email='benar@example.test' where id=$1", [client]);
  const again = await o("select public.line_up_client_mail('RECEIPT',$1)", [await one('select ref_id from public.client_mails where id=$1', [id])]);
  assert.deepEqual(again, { status: 'READY', id }); assert.equal((await take(id)).to, 'benar@example.test');
  await s('select public.finish_client_mail($1,null)', [id]);
  await s("select public.finish_client_mail($1,'LOGIN')", [id]);
  assert.equal((await mails())[0].status, 'SENT'); assert.equal(await take(id), null);
  const tryOut = await o("select public.line_up_client_mail('TEST',null)");
  assert.equal((await take(tryOut.id)).to, 'rd@example.test');
  for (const left of (await due()).filter(x => x !== tryOut.id)) assert.ok((await take(left)).data.invoice_token);
});

test('a practice receipt keeps its own number and gives way to the real one', async () => {
  const version = await agreed(true), work = await project(version);
  await pay(await bill(version, 50), 400000); await due();
  assert.deepEqual([(await receipt(work)).receipt_number, (await receipt(work)).is_practice], ['UJI-TT-0001', true]);
  await o("select public.mark_practice('quotation',$1,false)", [await one('select quotation_id from public.quotation_versions where id=$1', [version])]);
  await due(); await due();
  assert.deepEqual([(await receipt(work)).receipt_number, (await receipt(work)).is_practice], ['TT-0003', false]);
});

test('a client without an email is left alone', async () => {
  await pg.query('update public.clients set email=null where id=$1', [client]);
  const before = (await mails()).length, version = await agreed(), work = await project(version);
  await pay(await bill(version, 100), 800000); await due();
  assert.equal((await mails()).length, before);
  assert.equal((await o("select public.line_up_client_mail('RECEIPT',$1)", [(await receipt(work)).id])).status, 'NO_ADDRESS');
});

test('a buyer may leave only an email, and becomes one client', async () => {
  await pg.query("insert into public.bank_accounts(workspace_id,bank_name,account_number,account_holder_name,is_default,status) values($1,'Bank','000','N',true,'ACTIVE')", [ws]);
  const buy = (n, phone, email) => s("select public.start_purchase($1,'Sari Uji',$2,'Template W-5',array['W-5'],false,20000,$3,null,$4)", [`99999999-9999-4999-8999-${String(n).padStart(12, '0')}`, phone, 'ip' + n, email]);
  await fails(buy(1, '', ' '), /22023|needed/);
  await fails(buy(1, '', 'salah'), /23514/);
  for (const [n, phone, email] of [[2, '', 'Sari@Example.test'], [3, '+6281200000009', 'sari@example.test']]) {
    const start = await buy(n, phone, email); assert.equal(start.status, 'OK');
    await s('select public.claim_purchase($1,$2)', [start.token, 'QRIS']).catch(() => null);
    await o("select public.confirm_purchase($1,'QRIS')", [await one('select id from public.purchases where token=$1', [start.token])]);
  }
  assert.deepEqual((await pg.query("select phone, email from public.clients where name='Sari Uji'")).rows, [{ phone: '+6281200000009', email: 'sari@example.test' }]);
  const list = await due();
  const got = await take(list.at(-1));
  assert.equal(got.kind, 'PURCHASE'); assert.equal(got.to, 'sari@example.test'); assert.ok(got.data.token && got.data.invoice_token && got.data.amount > 0);
});

test('an order with a finished form thanks the client once', async () => {
  const send = async (n, email) => { const id = `88888888-9999-4999-8999-${String(n).padStart(12, '0')}`; await s("select public.submit_website_inbound_request($1,'Bu Rina','081200000000',$2,'','','Kebutuhan: Pembuatan website\n\nSitus katering rumahan.','website',$3)", [id, email, 'x' + n]); return s('select public.get_request_tracking($1)', [id]); };
  const token = await send(1, 'rina@example.test'), none = await send(2, '');
  assert.equal(await s('select public.line_up_order_mail($1)', [token]), null, 'not before the form is filled in');
  for (const t of [token, none]) await s("select public.submit_order_form($1,'website',$2::jsonb,'none','2026-12-28')", [t, JSON.stringify({ story: 'Situs katering rumahan.', goal: 'Pesanan masuk' })]);
  assert.equal(await s('select public.line_up_order_mail($1)', [token]), null, 'not without the robot check');
  for (const n of [1, 2]) await s("select public.enter_form('INBOUND',$1,'aa',true)", [`88888888-9999-4999-8999-${String(n).padStart(12, '0')}`]);
  const id = await s('select public.line_up_order_mail($1)', [token]);
  const got = await take(id);
  assert.deepEqual([got.kind, got.to, got.data.client, got.data.token], ['ORDER', 'rina@example.test', 'Bu Rina', token]);
  assert.equal(await s('select public.line_up_order_mail($1)', [token]), null); assert.equal(await s('select public.line_up_order_mail($1)', [none]), null);
});

test('nobody else reaches the mailbox', async () => {
  for (const sql of ['select secret_id from private.mail_accounts', "select public.take_client_mail(gen_random_uuid())", 'select public.due_client_mails()', 'select * from public.client_mails', 'select * from public.project_receipts']) await fails(as('anon', () => pg.query(sql)), /permission denied/);
  await fails(o('select secret_id from private.mail_accounts'), /permission denied/);
  await fails(o('select public.take_client_mail(gen_random_uuid())'), /permission denied/);
  await fails(as(ROLE, () => pg.query('select public.due_client_mails()'), 'aal1'), /42501|AAL2/);
  await o('select public.remove_mail_account()'); assert.equal(await o('select public.get_mail_account()'), null);
});
