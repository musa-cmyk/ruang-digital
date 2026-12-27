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
const ask = (name = 'Bu Contoh') => o('insert into public.testimonials(workspace_id,recipient_name) values ($1,$2) returning id', [ws, name]);
const tokenOf = id => one('select public_token from public.testimonials where id=$1', [id]);
const send = (token, more = {}) => { const v = { name: 'Bu Contoh', role: 'Pemilik toko', quote: 'Pekerjaannya rapi dan cepat.', avatar: 'hijab', ...more }; return s('select public.submit_testimonial($1,$2,$3,$4,$5)', [token, v.name, v.role, v.quote, v.avatar]); };
const publish = (id, on = true) => run('update public.testimonials set is_published=$2 where id=$1', [id, on]);
const shown = () => s('select public.get_public_testimonials()');

test('a client writes once through the link, and it stays private until published', async () => {
  const id = await ask();
  const token = await tokenOf(id);
  assert.match(token, /^[0-9a-f]{64}$/);
  assert.deepEqual(await s('select public.get_testimonial_request($1)', [token]), { recipient_name: 'Bu Contoh', state: 'OPEN' });
  assert.equal(await send(token), 'OK');
  assert.equal(await send(token, { quote: 'Kalimat lain dari orang lain.' }), 'SENT');
  assert.equal(await send('f'.repeat(64)), 'UNKNOWN');
  assert.deepEqual(await shown(), []);
  await publish(id);
  const [item] = await shown();
  assert.deepEqual(item, { id, quote: 'Pekerjaannya rapi dan cepat.', author_name: 'Bu Contoh', author_role: 'Pemilik toko', avatar: 'hijab', work_id: null });
  await publish(id, false);
  assert.deepEqual(await shown(), []);
  assert.deepEqual((await pg.query('select action from public.audit_logs where entity_id=$1 order by created_at', [id])).rows.map(row => row.action), ['CLIENT_SUBMIT', 'PUBLISH', 'UNPUBLISH']);
});

test('the owner cannot change what a client wrote, only its character', async () => {
  const id = await ask(); await send(await tokenOf(id));
  await fails(run("update public.testimonials set quote='Luar biasa sekali, nomor satu!' where id=$1", [id]), /client_words_locked/);
  await fails(run("update public.testimonials set author_name='Orang Lain' where id=$1", [id]), /client_words_locked/);
  await run("update public.testimonials set avatar='topi' where id=$1", [id]);
  await fails(run("update public.testimonials set source='OWNER' where id=$1", [id]), /42501|permission/);
  await run('delete from public.testimonials where id=$1', [id]);
});

test('typed in by the owner it needs the words, a name and permission', async () => {
  const add = (quote, name, allowed) => o('insert into public.testimonials(workspace_id,recipient_name,author_name,quote,allowed) values ($1,$2,$3,$4,$5) returning id', [ws, 'Pak Uji', name, quote, allowed]);
  await fails(publish(await add('Hasilnya sesuai kebutuhan.', 'Pak Uji', false)), /ready_to_publish/);
  await fails(publish(await ask()), /ready_to_publish/);
  await fails(add('Pendek', 'Pak Uji', true), /check/);
  const id = await add('Hasilnya sesuai kebutuhan.', 'Pak Uji', true);
  await publish(id);
  assert.equal((await shown()).length, 1);
  assert.equal(await send(await tokenOf(id)), 'SENT');
});

test('without MFA, or as a visitor, nothing is readable', async () => {
  assert.equal((await as('authenticated', () => pg.query('select * from public.testimonials'), 'aal1')).rows.length, 0);
  await fails(as('anon', () => pg.query('select * from public.testimonials')), /42501|permission/);
  for (const role of ['anon', 'authenticated']) await fails(as(role, () => pg.query('select public.get_public_testimonials()')), /42501|permission/);
});

test('a visitor review waits for the owner, keeps its words and is limited', async () => {
  const review = (id, ip, quote = 'Aplikasinya mudah dipakai anak-anak.') => s('select public.submit_visitor_testimonial($1,$2,$3,$4,$5,$6,$7)', [id, 'Bu Tamu', '', quote, 'wanita', 'Bedugin', ip]);
  const first = crypto.randomUUID();
  assert.equal(await review(first, 'a'), 'ACCEPTED');
  assert.equal(await review(first, 'a'), 'ACCEPTED');
  const rows = (await as('authenticated', () => pg.query("select id,is_published,about from public.testimonials where source='VISITOR'"))).rows;
  assert.equal(rows.length, 1); assert.equal(rows[0].is_published, false); assert.equal(rows[0].about, 'Bedugin');
  assert.ok(!(await shown()).some(item => item.id === rows[0].id));
  await fails(run("update public.testimonials set quote='Terbaik sedunia, nomor satu!' where id=$1", [rows[0].id]), /client_words_locked/);
  await publish(rows[0].id);
  const item = (await shown()).find(entry => entry.id === rows[0].id);
  assert.deepEqual(Object.keys(item).sort(), ['author_name', 'author_role', 'avatar', 'id', 'quote', 'work_id']);
  await review(crypto.randomUUID(), 'a'); await review(crypto.randomUUID(), 'a');
  assert.equal(await review(crypto.randomUUID(), 'a'), 'RATE_LIMITED');
  assert.equal(await review(crypto.randomUUID(), 'b'), 'ACCEPTED');
  await fails(review(crypto.randomUUID(), 'c', 'Pendek'), /check/);
  for (const role of ['anon', 'authenticated']) await fails(as(role, () => pg.query("select public.submit_visitor_testimonial(gen_random_uuid(),'A','','x','pria','','z')")), /42501|permission/);
});

test('a testimonial can belong to a work, and only a published work is named', async () => {
  const work = await o("insert into public.portfolio_items(workspace_id,title,category,summary,image_path,phone_image_path,story_problem,client_allowed) values ($1,'Jaitke','kasir','Etalase','karya/jaitke.webp','karya/jaitke-hp.webp','Katalog tercecer.',true) returning id", [ws]);
  const id = await ask('Bu Karya'); await send(await tokenOf(id)); await publish(id);
  await run('update public.testimonials set portfolio_item_id=$2 where id=$1', [id, work]);
  const mine = async () => (await shown()).find(item => item.id === id).work_id;
  assert.equal(await mine(), null);
  await run('update public.portfolio_items set is_published=true where id=$1', [work]);
  assert.equal(await mine(), work);
  await fails(run('update public.testimonials set portfolio_item_id=gen_random_uuid() where id=$1', [id]), /42501|23503|policy/);
  await run('delete from public.portfolio_items where id=$1', [work]);
  assert.equal(await mine(), null);
});

test('visitors count once per page per day, without a trace of who', async () => {
  const visit = (path, who) => s('select public.record_site_visit($1,$2)', [path, who]);
  await visit('/', 'a'); await visit('/', 'a'); await visit('/', 'b'); await visit('/portfolio/jaitke', 'a'); await visit('klik/jaitke', 'a');
  const rows = (await as('authenticated', () => pg.query('select path,visitors from public.site_visits order by path'))).rows;
  assert.deepEqual(Object.fromEntries(rows.map(row => [row.path, row.visitors])), { '*': 2, '/': 2, '/portfolio/jaitke': 1, 'klik/jaitke': 1 });
  await pg.query("update private.site_visit_seen set day = day - 1");
  await visit('/', 'c');
  assert.equal(await one('select count(*)::int from private.site_visit_seen'), 2);
  await fails(visit('/<script>', 'a'), /22023|Invalid/); await fails(visit('*', 'a'), /22023|Invalid/);
  assert.equal((await as('authenticated', () => pg.query('select * from public.site_visits'), 'aal1')).rows.length, 0);
  await fails(run("update public.site_visits set visitors=9999"), /42501|permission/);
  await fails(as('anon', () => pg.query("select public.record_site_visit('/','x')")), /42501|permission/);
});
