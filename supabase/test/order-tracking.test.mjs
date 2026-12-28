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


const run = (sql, params) => as('authenticated', () => pg.query(sql, params));

const sub = '99999999-9999-4999-8999-999999999999';
const track = (token) => s('select public.get_public_order($1)', [token]);
const newClient = async (name) => one("insert into public.clients(workspace_id,name,type) values ($1,$2,'COMPANY') returning id", [ws, name]);
const send = async (id) => { assert.equal(await s("select public.submit_website_inbound_request($1,'Bu Rahasia','081200000000','','','','Kebutuhan toko yang rahasia','kasir','ip')", [id]), 'ACCEPTED'); return s('select public.get_request_tracking($1)', [id]); };

test('one link follows an order from the form to the finished project', async () => {
  const token = await send(sub);
  assert.match(token, /^[0-9a-f]{64}$/);
  let seen = await track(token);
  assert.deepEqual([seen.step, seen.service, seen.project, seen.quotation, seen.invoices], ['SENT', 'kasir', null, null, []]);
  const request = await one('select id from public.inbound_requests where tracking_token=$1', [token]);
  await o("update public.inbound_requests set status='REVIEWED', reviewed_at=now() where id=$1 returning id", [request]);
  assert.equal((await track(token)).step, 'TALK');
  const c = await newClient('Toko Rahasia');
  await o("update public.inbound_requests set status='CONVERTED', converted_client_id=$2 where id=$1 returning id", [request, c]);
  const id = await o("select public.create_project($1,null,'Aplikasi kasir','catatan dalam','2026-12-01','2027-01-31',array['Bahan','Kerja'])", [c]);
  assert.equal(await o('select inbound_request_id from public.projects where id=$1', [id]), request);
  const stage = await o("select id from public.milestones where project_id=$1 and name='Bahan'", [id]);
  await run('update public.milestones set is_done=true where id=$1', [stage]);
  await run("update public.projects set client_note='  Contoh layarnya sudah bisa dicoba. ' where id=$1", [id]);
  await o("select public.set_project_status($1,'BLOCKED','alasan dalam yang rahasia')", [id]);
  seen = await track(token);
  assert.deepEqual([seen.step, seen.project.progress, seen.project.status, seen.project.note], ['WORK', 50, 'BLOCKED', 'Contoh layarnya sudah bisa dicoba.']);
  assert.deepEqual(seen.project.stages, [{ name: 'Bahan', progress: 100 }, { name: 'Kerja', progress: 0 }]);
  assert.ok(seen.project.note_at);
  assert.ok(!/rahasia|0812|dalam/i.test(JSON.stringify(seen)), JSON.stringify(seen));
  const own = await o('select tracking_token from public.projects where id=$1', [id]);
  assert.notEqual(own, token); assert.deepEqual(await track(own), seen);
  await run('update public.milestones set is_done=true where project_id=$1', [id]);
  await o("select public.set_project_status($1,'COMPLETED',null)", [id]);
  assert.equal((await track(token)).step, 'DONE');
});

test('nothing is guessed: two possible requests, unknown and refused links', async () => {
  const c = await newClient('Dua');
  for (const id of ['99999999-9999-4999-8999-999999999991', '99999999-9999-4999-8999-999999999992']) await o("update public.inbound_requests set status='CONVERTED', converted_client_id=$2 where tracking_token=$1 returning id", [await send(id), c]);
  const id = await o("select public.create_project($1,null,'P',null,null,null,array['A'])", [c]);
  assert.equal(await o('select inbound_request_id from public.projects where id=$1', [id]), null);
  assert.equal(await track('x'), null); assert.equal(await s('select public.get_request_tracking(gen_random_uuid())'), null);
  const no = await send('99999999-9999-4999-8999-999999999993');
  await o("update public.inbound_requests set status='REJECTED', reviewed_at=now() where tracking_token=$1 returning id", [no]);
  assert.equal((await track(no)).step, 'CLOSED');
  await fails(run("update public.projects set tracking_token='a' where id=$1", [id]), /42501/);
  await fails(run('update public.projects set inbound_request_id=gen_random_uuid() where id=$1', [id]), /P0001/);
});

test('only the site itself reads the link', async () => {
  await fails(as('anon', () => pg.query("select public.get_public_order('a')")), /42501/);
  await fails(o("select public.get_public_order('a')"), /42501/);
});
