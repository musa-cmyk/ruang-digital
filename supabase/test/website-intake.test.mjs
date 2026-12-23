import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

// Isolated PostgreSQL (WASM) with every real migration; not a remote test.
const migrationDir = new URL('../migrations/', import.meta.url);
const owner = '11111111-1111-4111-8111-111111111111';
const workspace = '33333333-3333-4333-8333-333333333333';
const pg = new PGlite();
await pg.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; grant usage on schema public, auth to anon, authenticated, service_role;
  create table auth.users(id uuid primary key);
  create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status text);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb; $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid; $$;
`);
for (const file of readdirSync(migrationDir).filter(name => name.endsWith('.sql')).sort()) await pg.exec(readFileSync(new URL(file, migrationDir), 'utf8'));
await pg.exec(`
  insert into auth.users values ('${owner}');
  insert into public.workspaces(id,name,slug) values ('${workspace}','Intake test','intake');
  insert into public.user_profiles(workspace_id,auth_user_id,name,email) values ('${workspace}','${owner}','Test','owner@example.invalid');
`);

async function submit({ id = crypto.randomUUID(), ip = 'ip-a', name = 'Budi', message = 'Butuh website toko.', role = 'service_role' } = {}) {
  await pg.exec(`set role ${role}`);
  try {
    const { rows } = await pg.query('select public.submit_website_inbound_request($1,$2,$3,$4,$5,$6,$7,$8,$9) as r', [id, name, '08123456789', '', '', '', message, 'website', ip]);
    return rows[0].r;
  } finally { await pg.exec('reset role'); }
}
const count = async () => (await pg.query('select count(*)::int as n from public.inbound_requests')).rows[0].n;

test('anon and authenticated cannot submit directly', async () => {
  for (const role of ['anon', 'authenticated']) await assert.rejects(() => submit({ role }), error => error.code === '42501');
  assert.equal(await count(), 0);
});

test('server submission creates one NEW website request in the owner workspace', async () => {
  const id = crypto.randomUUID();
  assert.equal(await submit({ id }), 'ACCEPTED');
  assert.equal(await submit({ id }), 'ACCEPTED');
  const { rows } = await pg.query('select workspace_id, source, status, sender_email, converted_lead_id from public.inbound_requests');
  assert.deepEqual(rows, [{ workspace_id: workspace, source: 'WEBSITE', status: 'NEW', sender_email: null, converted_lead_id: null }]);
  assert.equal((await pg.query('select (select count(*) from public.leads)::int + (select count(*) from public.clients)::int as n')).rows[0].n, 0);
});

test('invalid input is rejected by the database', async () => {
  await assert.rejects(() => submit({ name: ' ' }), error => error.code === '22023');
  await assert.rejects(() => submit({ message: 'x'.repeat(3001) }), error => error.code === '22023');
});

test('per-visitor and global hourly limits hold', async () => {
  for (let i = 0; i < 5; i++) assert.equal(await submit({ ip: 'ip-b' }), 'ACCEPTED');
  assert.equal(await submit({ ip: 'ip-b' }), 'RATE_LIMITED');
  assert.equal(await submit({ ip: 'ip-c' }), 'ACCEPTED');
  while (await count() < 60) assert.equal(await submit({ ip: crypto.randomUUID() }), 'ACCEPTED');
  assert.equal(await submit({ ip: 'ip-new' }), 'RATE_LIMITED');
});

test('intake stops when no active owner workspace exists', async () => {
  await pg.exec("update public.user_profiles set status = 'DISABLED'");
  await assert.rejects(() => submit(), error => error.code === 'P0001');
});
