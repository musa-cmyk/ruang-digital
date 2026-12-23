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
const begin = async id => s('select public.begin_gateway_payment($1,$2)', [await token(id), 'SANDBOX']);
const settle = (order, outcome, amount, env = 'SANDBOX') => s('select public.settle_gateway_payment($1,$2,$3,$4,$5,$6,$7,now())', [order, env, outcome, amount, outcome.toLowerCase(), 'tx', 'qris']);

test('numbers are allocated once, on issue only', async () => {
  const id = await draft();
  assert.equal((await row(id)).invoice_number, null);
  assert.equal(await issue(id), 'INV-0001');
  assert.equal(await issue(id), 'INV-0001');
  assert.equal(await issue(await draft()), 'INV-0002');
});

test('issued invoices cannot be edited, deleted or rewritten', async () => {
  const id = await issued(500000);
  await fails(o('select public.save_invoice_draft($1,$2,$3,null,$4)', [id, client, '2099-01-01', items(1)]), /immutable/);
  await fails(pg.query('update public.invoices set total=1 where id=$1', [id]), /immutable/);
  await fails(pg.query('delete from public.invoices where id=$1', [id]), /cannot be deleted/);
  await fails(pg.query('update public.invoice_items set unit_price=1 where invoice_id=$1', [id]), /immutable/);
});

test('invalid drafts cannot be issued', async () => {
  await fails(o('select public.save_invoice_draft(null,$1,null,null,$2)', [client, '[]']), /between 1 and 100/);
  const noDate = await o('select public.save_invoice_draft(null,$1,null,null,$2)', [client, items(1000)]);
  await fails(issue(noDate), /due date/);
  await fails(issue(await draft(0)), /whole rupiah/);
  await fails(issue(await draft(10.5)), /whole rupiah/);
});

test('manual payments derive status, block overpayment and ignore double clicks', async () => {
  const id = await issued(1000000), request = crypto.randomUUID();
  const first = await pay(id, 400000, request);
  assert.equal(await pay(id, 400000, request), first);
  assert.deepEqual([(await row(id)).payment_status, Number((await row(id)).balance)], ['PARTIALLY_PAID', 600000]);
  await fails(pay(id, 600001), /exceeds/);
  await fails(pay(id, -5), /whole rupiah/);
  await fails(pay(id, 1, crypto.randomUUID(), '2099-01-01'), /future/);
  await pay(id, 600000);
  assert.equal((await row(id)).payment_status, 'PAID');
  await fails(o('select public.void_invoice($1,$2)', [id, 'salah buat']), /cannot be voided/);
  await o('select public.reverse_payment($1,$2)', [first, 'salah catat']);
  assert.deepEqual([(await row(id)).payment_status, Number((await row(id)).balance)], ['PARTIALLY_PAID', 400000]);
  await fails(pg.query('update public.payments set amount=1 where id=$1', [first]), /immutable/);
  await fails(pg.query('delete from public.payments where id=$1', [first]), /cannot be deleted/);
});

test('overdue is derived from the due date', async () => {
  const id = await o('select public.save_invoice_draft(null,$1,$2,null,$3)', [client, '2020-01-01', items(1000)]);
  await issue(id);
  assert.equal((await row(id)).payment_status, 'OVERDUE');
});

test('gateway payment settles once despite duplicate and late notifications', async () => {
  const id = await issued(750000), tx = await begin(id);
  assert.match(tx.order_id, /^INV-\d{4}-[0-9a-f]{12}$/);
  await s('select public.attach_gateway_page($1,$2)', [tx.order_id, 'https://app.sandbox.midtrans.com/x']);
  assert.equal((await begin(id)).order_id, tx.order_id);
  assert.equal(await settle(tx.order_id, 'PENDING', 750000), 'PENDING');
  assert.equal(await settle(tx.order_id, 'PAID', 750000), 'PAID');
  assert.equal(await settle(tx.order_id, 'PAID', 750000), 'PAID');
  assert.equal(await settle(tx.order_id, 'PENDING', 750000), 'PAID');
  assert.equal(await settle(tx.order_id, 'FAILED', 750000), 'PAID');
  assert.equal((await row(id)).payment_status, 'PAID');
  assert.equal(await one('select count(*)::int from public.payments where gateway_order_id=$1 and is_test', [tx.order_id]), 1);
  await fails(begin(id), /already paid/);
});

test('wrong amount, environment or order never records money', async () => {
  const id = await issued(300000), tx = await begin(id);
  await fails(settle(tx.order_id, 'PAID', 1), /amount mismatch/);
  await fails(settle(tx.order_id, 'PAID', 300000, 'PRODUCTION'), /environment mismatch/);
  assert.equal(await settle('INV-9999-x', 'PAID', 300000), 'UNKNOWN_ORDER');
  assert.equal(Number((await row(id)).paid), 0);
});

test('payment after an expiry notice, a void or a second payment is still recorded', async () => {
  const late = await issued(100000), a = await begin(late);
  await settle(a.order_id, 'FAILED', 100000);
  assert.equal(await settle(a.order_id, 'PAID', 100000), 'PAID');
  assert.equal((await row(late)).payment_status, 'PAID');
  const voided = await issued(100000), b = await begin(voided);
  await o('select public.void_invoice($1,$2)', [voided, 'dibatalkan klien']);
  await settle(b.order_id, 'PAID', 100000);
  const both = await issued(100000), c = await begin(both);
  await pay(both, 60000);
  await settle(c.order_id, 'PAID', 100000);
  const unallocated = async order => Number(await one('select p.amount - coalesce((select sum(amount) from public.payment_allocations where payment_id=p.id),0) from public.payments p where gateway_order_id=$1', [order]));
  assert.equal(await unallocated(b.order_id), 100000);
  assert.equal(await unallocated(c.order_id), 60000);
  assert.equal(Number((await row(both)).balance), 0);
});

test('a refund reopens the balance and stays reversed', async () => {
  const id = await issued(200000), tx = await begin(id);
  await settle(tx.order_id, 'PAID', 200000);
  assert.equal(await settle(tx.order_id, 'REFUNDED', 200000), 'REFUNDED');
  assert.equal(await settle(tx.order_id, 'PAID', 200000), 'REFUNDED');
  assert.equal(Number((await row(id)).balance), 200000);
});

test('quotation billing: down payment, remainder, and never above the agreed total', async () => {
  const quote = await o('select public.create_quotation_draft($1,null)', [client]);
  const version = quote.version?.id ?? quote.initialVersion?.id ?? await one('select id from public.quotation_versions limit 1');
  await as('authenticated', () => pg.query('insert into public.quotation_items(quotation_version_id,description,quantity,unit,unit_price) values ($1,$2,1,$3,3000001)', [version, 'Web', 'paket']));
  const from = (percent) => o('select public.create_invoice_from_quotation($1,$2,$3)', [version, percent, '2099-01-01']);
  await fails(from(50), /must be issued/);
  await o('select public.issue_quotation_version($1)', [version]);
  const dp = await from(50);
  assert.equal(Number((await row(dp)).total), 1500001);
  await fails(from(60), /exceeds the quotation/);
  await fails(o('select public.save_invoice_draft($1,$2,$3,null,$4)', [dp, client, '2099-01-01', items(4000000)]), /exceeds the quotation/);
  const rest = await from(null);
  assert.equal(Number((await row(rest)).total), 1500000);
  await fails(from(null), /fully billed/);
  await o('select public.void_invoice($1,$2)', [rest, 'ganti termin']);
  assert.equal(Number((await row(await from(null))).total), 1500000);
});

test('access: AAL1, anon and API roles cannot read, write or settle', async () => {
  const id = await issued(1000);
  assert.equal((await as('authenticated', () => pg.query('select * from public.invoices'), 'aal1')).rows.length, 0);
  await fails(as('authenticated', () => pg.query('select public.issue_invoice($1)', [id]), 'aal1'), /42501|AAL2/);
  for (const role of ['anon', 'authenticated', 'service_role']) {
    await fails(as(role, () => pg.query("update public.invoices set status='VOID'")), /42501|permission/);
    await fails(as(role, () => pg.query('insert into public.payment_allocations(payment_id,invoice_id,amount) values (gen_random_uuid(),$1,1)', [id])), /42501|permission/);
  }
  for (const role of ['anon', 'authenticated']) {
    await fails(as(role, () => pg.query('select public.settle_gateway_payment($1,$2,$3,1,null,null,null,null)', ['x', 'SANDBOX', 'PAID'])), /42501|permission/);
    await fails(as(role, () => pg.query('select public.get_public_invoice($1)', ['x'])), /42501|permission/);
  }
  await fails(as('service_role', () => pg.query('select public.reverse_payment(gen_random_uuid(),$1)', ['abc'])), /42501|permission/);
});

test('public invoice hides drafts and internal identifiers', async () => {
  const id = await draft();
  assert.equal(await s('select public.get_public_invoice($1)', [await token(id)]), null);
  await issue(id);
  const data = await s('select public.get_public_invoice($1)', [await token(id)]);
  assert.equal(data.client_name, 'Toko');
  assert.ok(!JSON.stringify(data).includes(ws) && !JSON.stringify(data).includes(id));
});

test('audit log records money actions without the secret link', async () => {
  const { rows } = await pg.query("select action, entity_type, coalesce(after_state,'{}') ? 'public_token' as leaked from public.audit_logs where entity_type in ('invoices','payments')");
  for (const key of ['ISSUE', 'VOID', 'RECORD', 'REVERSE']) assert.ok(rows.some(entry => entry.action === key), key);
  assert.ok(rows.every(entry => !entry.leaked));
});
