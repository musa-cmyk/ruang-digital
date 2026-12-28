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
const image = `${crypto.randomUUID()}.webp`;
const add = (more = {}) => { const v = { title: 'Situs toko', category: 'website', summary: 'Ringkas', url: null, image, allowed: true, project: null, ...more }; return o('insert into public.portfolio_items(workspace_id,project_id,title,category,summary,live_url,image_path,client_allowed) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id', [ws, v.project, v.title, v.category, v.summary, v.url, v.image, v.allowed]); };
const publish = (id, on = true) => run('update public.portfolio_items set is_published=$2 where id=$1', [id, on]);
const shown = () => s('select public.get_public_portfolio()');

test('a work stays private until published, and shows no internal identifiers', async () => {
  const id = await add({ url: 'https://contoh.test' });
  assert.deepEqual(await shown(), []);
  await publish(id);
  const [item] = await shown();
  assert.deepEqual(Object.keys(item).sort(), ['category', 'id', 'image_path', 'is_free', 'likes', 'live_url', 'phone_image_path', 'rating', 'rating_count', 'story_built', 'story_problem', 'story_result', 'summary', 'title']);
  await publish(id, false);
  assert.deepEqual(await shown(), []);
  assert.deepEqual((await pg.query("select action from public.audit_logs where entity_id=$1 order by created_at", [id])).rows.map(row => row.action), ['PUBLISH', 'UNPUBLISH']);
});

test('publishing needs a picture and the owner permission, also afterwards', async () => {
  await fails(publish(await add({ allowed: false })), /portfolio_ready_to_publish/);
  await fails(publish(await add({ image: null })), /portfolio_ready_to_publish/);
  const id = await add(); await publish(id);
  await fails(run('update public.portfolio_items set client_allowed=false where id=$1', [id]), /portfolio_ready_to_publish/);
  await run('delete from public.portfolio_items where id=$1', [id]);
  assert.deepEqual(await shown(), []);
});

test('unsafe links, paths and categories are refused', async () => {
  for (const url of ['http://contoh.test', 'javascript:alert(1)', 'https://a b']) await fails(add({ url }), /live_url/);
  for (const path of ['../x.webp', 'https://x/y.webp', 'a.svg']) await fails(add({ image: path }), /image_path/);
  await fails(add({ category: 'lain' }), /category/);
  await fails(add({ project: crypto.randomUUID() }), /row-level security|foreign key/);
});

test('Android works may use a picture shipped with the website, but no other path', async () => {
  const id = await add({ category: 'android', image: 'karya/konverta.webp' }); await publish(id);
  assert.equal((await shown()).find(item => item.id === id).image_path, 'karya/konverta.webp');
  for (const path of ['karya/../rahasia.webp', 'karya/a/b.webp', 'karya/a.svg', 'karya/.webp', 'lain/a.webp', 'karya/a.webp\nx']) await fails(add({ image: path }), /image_path/);
});

test('featured works come first', async () => {
  const first = await add({ title: 'Lama' }); await publish(first);
  const second = await add({ title: 'Baru' }); await publish(second);
  await run('update public.portfolio_items set is_featured=true where id=$1', [first]);
  assert.equal((await shown())[0].id, first);
});

test('one project appears at most once', async () => {
  const project = await o("select public.create_project($1,null,'Situs',null,null,null,array['A'])", [client]);
  await add({ project });
  await fails(add({ project }), /portfolio_items_project_id_key/);
});

test('only the OWNER with MFA manages works and pictures; only the website server reads the public list', async () => {
  await add();
  assert.equal((await as('authenticated', () => pg.query('select * from public.portfolio_items'), 'aal1')).rows.length, 0);
  for (const role of ['anon', 'service_role']) await fails(as(role, () => pg.query('select * from public.portfolio_items')), /permission denied/);
  for (const role of ['anon', 'authenticated']) await fails(as(role, () => pg.query('select public.get_public_portfolio()')), /permission denied/);
  await fails(run("update public.portfolio_items set published_at=now()"), /permission denied/);
  const put = bucket => pg.query("insert into storage.objects(bucket_id,name) values ($1,'x.webp')", [bucket]);
  await as('authenticated', () => put('portfolio'));
  await fails(as('authenticated', () => put('other')), /row-level security/);
  await fails(as('authenticated', () => put('portfolio'), 'aal1'), /row-level security/);
  await fails(as('anon', () => put('portfolio')), /row-level security/);
  assert.equal(await one("select public from storage.buckets where id='portfolio'"), true);
});
