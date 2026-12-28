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

const work = async (title, free = true, shown = true) => one(`insert into public.portfolio_items(workspace_id,title,category,summary,live_url,image_path,client_allowed,is_free,is_published) values ($1,$2,'website','Cerita','https://contoh.test','karya/x.webp',true,$3,$4) returning id`, [ws, title, free, shown]);
const rate = (item, who, stars, vote, ip = 'ip-1') => s('select public.rate_work($1,$2,$3,$4,$5)', [item, who, ip, stars, vote]);
const say = (item, message = 'Tolong tambah mode gelap.', ip = 'ip-1', id = null, name = 'Bu Contoh') => s('select public.submit_work_feedback(coalesce($1::uuid, gen_random_uuid()),$2,$3,$4,$5)', [id, item, name, message, ip]);
const listed = async (id) => (await s('select public.get_public_portfolio()')).find((row) => row.id === id);

test('one opinion per browser, which can be changed and taken back', async () => {
  const id = await work('Satu');
  assert.deepEqual([(await listed(id)).rating, (await listed(id)).rating_count, (await listed(id)).likes], [null, 0, 0]);
  assert.deepEqual(await rate(id, 'a', 5, 1), { status: 'OK', rating: 5, rating_count: 1, likes: 1 });
  assert.deepEqual(await rate(id, 'a', 4, null), { status: 'OK', rating: 4, rating_count: 1, likes: 0 });
  assert.equal((await rate(id, 'b', 5, -1)).rating, 4.5);
  const row = await listed(id);
  assert.deepEqual([row.rating, row.rating_count, row.likes], [4.5, 2, 0]);
  assert.ok(!JSON.stringify(row).includes('dislike') && !('vote' in row));
  assert.equal((await rate(id, 'a', null, null)).rating_count, 1);
  assert.equal(await o('select count(*)::int from public.work_ratings where portfolio_item_id=$1 and vote=-1', [id]), 1);
});

test('strange values, hidden works and many votes from one place are refused', async () => {
  const id = await work('Dua'); const hidden = await work('Sembunyi', true, false);
  await fails(rate(id, 'a', 6, null), /23514/); await fails(rate(id, 'a', null, 2), /23514/); await fails(rate(id, '', 5, null), /22023/);
  assert.equal((await rate(hidden, 'a', 5, null)).status, 'UNKNOWN');
  for (const who of ['1', '2', '3', '4', '5']) assert.equal((await rate(id, who, 5, 1, 'ip-9')).status, 'OK');
  assert.equal((await rate(id, '6', 5, 1, 'ip-9')).status, 'RATE_LIMITED');
  assert.equal((await rate(id, '5', 1, null, 'ip-9')).status, 'OK');
});

test('feedback is for free works, arrives once, and the owner only ticks it off or removes it', async () => {
  const id = await work('Tiga'); const paid = await work('Pesanan', false);
  const sent = '99999999-9999-4999-8999-999999999999';
  assert.equal(await say(id, undefined, 'ip-2', sent), 'ACCEPTED'); assert.equal(await say(id, undefined, 'ip-2', sent), 'ACCEPTED');
  assert.equal(await o('select count(*)::int from public.work_feedback'), 1);
  assert.equal(await say(paid), 'UNKNOWN'); await fails(say(id, 'abc'), /23514/);
  for (let n = 0; n < 4; n += 1) assert.equal(await say(id, undefined, 'ip-2', null, ''), 'ACCEPTED');
  assert.equal(await say(id, undefined, 'ip-2'), 'RATE_LIMITED');
  await run("update public.work_feedback set status='DONE' where submission_id=$1", [sent]);
  await fails(run("update public.work_feedback set message='lain sekali'"), /42501/);
  await fails(run('delete from public.work_ratings'), /42501/);
  await run('delete from public.work_feedback where submission_id=$1', [sent]);
  assert.equal(await o('select count(*)::int from public.work_feedback'), 4);
});

test('nobody else reaches the tables or the functions', async () => {
  for (const table of ['work_ratings', 'work_feedback']) { await fails(as('anon', () => pg.query(`select * from public.${table}`)), /42501/); await fails(as('service_role', () => pg.query(`select * from public.${table}`)), /42501/); }
  await fails(as('anon', () => pg.query("select public.rate_work(gen_random_uuid(),'a','b',5,1)")), /42501/);
  await fails(o("select public.submit_work_feedback(gen_random_uuid(),gen_random_uuid(),'a','bcdef','c')"), /42501/);
});
