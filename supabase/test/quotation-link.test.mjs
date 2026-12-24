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

const lead = '55555555-5555-4555-8555-555555555555';
await pg.exec(`insert into public.leads(id,workspace_id,contact_name,company_name,title,source) values ('${lead}','${ws}','Bu Contoh','Toko Contoh','Situs toko','MANUAL')`);
async function quote({ valid = '2099-01-01', issue = true } = {}) {
  const id = await o('insert into public.quotations(workspace_id,lead_id) values ($1,$2) returning id', [ws, lead]);
  const version = await o('insert into public.quotation_versions(quotation_id,version_number,scope,valid_until) values ($1,1,$2,$3) returning id', [id, 'Katalog', valid]);
  await o('insert into public.quotation_items(quotation_version_id,description,quantity,unit,unit_price) values ($1,$2,1,$3,500000) returning id', [version, 'Situs', 'paket']);
  if (issue) await o('select public.issue_quotation_version($1)', [version]);
  return { id, version, token: await one('select public_token from public.quotation_versions where id=$1', [version]) };
}
const read = token => s('select public.get_public_quotation($1)', [token]);
const accept = (token, name = 'Bu Contoh') => s('select public.accept_public_quotation($1,$2)', [token, name]);

test('a client reads and accepts an issued quotation once', async () => {
  const { version, token } = await quote();
  const seen = await read(token);
  assert.equal(seen.state, 'OPEN'); assert.equal(seen.client_name, 'Toko Contoh'); assert.equal(Number(seen.total), 500000); assert.equal(seen.items.length, 1);
  assert.equal(await accept(token), 'OK');
  assert.equal(await accept(token, 'Orang Lain'), 'ACCEPTED');
  assert.equal((await read(token)).accepted_name, 'Bu Contoh');
  assert.equal(await one("select count(*)::int from public.audit_logs where entity_id=$1 and action='CLIENT_ACCEPT'", [version]), 1);
});

test('drafts, unknown links, expired and replaced versions cannot be accepted', async () => {
  const draft = await quote({ issue: false });
  assert.equal(await read(draft.token), null); assert.equal(await accept(draft.token), 'UNKNOWN'); assert.equal(await accept('x'), 'UNKNOWN');
  const old = await quote({ valid: '2020-01-01' }).catch(() => null);
  if (old) assert.equal(await accept(old.token), 'EXPIRED');
  const first = await quote();
  const second = await o('insert into public.quotation_versions(quotation_id,version_number,valid_until) values ($1,2,$2) returning id', [first.id, '2099-01-01']);
  assert.equal((await read(first.token)).state, 'OPEN');
  await o('insert into public.quotation_items(quotation_version_id,description,quantity,unit,unit_price) values ($1,$2,1,$3,1) returning id', [second, 'Baru', 'paket']);
  await o('select public.issue_quotation_version($1)', [second]);
  assert.notEqual(await accept(first.token), 'OK');
});

test('nobody else can call the link functions, and a name is required', async () => {
  const { token } = await quote();
  for (const role of ['anon', 'authenticated']) for (const sql of ['select public.get_public_quotation($1)', "select public.accept_public_quotation($1,'Penyusup')"]) await fails(as(role, () => one(sql, [token])), /permission denied/);
  await fails(accept(token, ' '), /accepted_name|check/);
  assert.equal((await read(token)).state, 'OPEN');
});

test('the owner cannot choose a token or fake an acceptance', async () => {
  const { id } = await quote();
  const version = await o("insert into public.quotation_versions(quotation_id,version_number,public_token,accepted_name,accepted_at) values ($1,2,'tebakan','Palsu',now()) returning id", [id]);
  const row = (await pg.query('select public_token,accepted_name from public.quotation_versions where id=$1', [version])).rows[0];
  assert.match(row.public_token, /^[0-9a-f]{64}$/); assert.equal(row.accepted_name, null);
  await fails(o("update public.quotation_versions set accepted_name='Palsu' where id=$1 returning id", [version]), /permission denied/);
});
