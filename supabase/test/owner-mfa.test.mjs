import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

// Real isolated PostgreSQL (WASM), not a remote session/JWT or HTTP E2E.
// Auth functions and catalog are minimal fixtures; application SQL is unmodified.
const migrationDir = new URL('../migrations/', import.meta.url);
const owner = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const workspace = '33333333-3333-4333-8333-333333333333';
const clientId = '44444444-4444-4444-8444-444444444444';
const otherWorkspace = '55555555-5555-4555-8555-555555555555';
const otherClient = '66666666-6666-4666-8666-666666666666';
const pg = new PGlite();
await pg.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; grant usage on schema public, auth to anon, authenticated;
  create table auth.users(id uuid primary key);
  create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status text);
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
  $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid; $$;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to service_role;
`);
for (const file of readdirSync(migrationDir).filter(name => name.endsWith('.sql')).sort()) {
  try { await pg.exec(readFileSync(new URL(file, migrationDir), 'utf8')); }
  catch (error) { throw new Error(`Migration failed: ${file}: ${error.message}`, { cause: error }); }
}
await pg.exec(`
  insert into auth.users values ('${owner}'), ('${other}');
  insert into public.workspaces(id,name,slug) values ('${workspace}','FT2 local test','ft2-local');
  insert into public.workspaces(id,name,slug) values ('${otherWorkspace}','Other workspace','ft2-other');
  insert into public.user_profiles(workspace_id,auth_user_id,name,email)
    values ('${workspace}','${owner}','FT2 test','owner@example.invalid');
  insert into public.number_sequences(workspace_id,sequence_key,prefix,padding,next_value)
    values ('${workspace}','QUOTATION','QT-',4,1);
  insert into auth.mfa_factors(user_id,status) values ('${owner}','verified');
  insert into public.clients(id,workspace_id,name,type)
    values ('${otherClient}','${otherWorkspace}','Other workspace fixture','COMPANY');
`);

async function session(aal, callback, userId = owner, role = 'authenticated') {
  await pg.exec(`set role ${role}`);
  await pg.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: userId, ...(aal ? { aal } : {}) })]);
  try { return await callback(); }
  finally { await pg.exec('reset role'); }
}
async function reject(query, params = [], code = '42501') {
  await assert.rejects(() => pg.query(query, params), error => error.code === code);
}
let quote, version, version2;

test('AAL1 enrollment bootstrap returns only caller-bound role/status/workspace', async () => {
  await session('aal1', async () => {
    const { rows } = await pg.query('select public.get_owner_auth_context() as context');
    assert.deepEqual(rows[0].context, { role: 'OWNER', status: 'ACTIVE', workspace_id: workspace, mfa_required: true });
    assert.equal((await pg.query('select * from public.user_profiles')).rows.length, 0);
    const result = await pg.query("update public.user_profiles set name='unauthorized' where auth_user_id=$1 returning *", [owner]);
    assert.equal(result.rows.length, 0);
  });
});

test('anonymous and non-OWNER callers cannot use the bootstrap or issue RPC', async () => {
  await session(null, async () => {
    await reject('select public.get_owner_auth_context()');
    await reject('select public.issue_quotation_version(null)');
  }, other, 'anon');
  await session('aal2', async () => {
    assert.equal((await pg.query('select public.get_owner_auth_context() as context')).rows[0].context, null);
    await reject('select public.issue_quotation_version(null)');
  }, other);
});

test('AAL2 active OWNER can create draft and items using existing FT1 SQL', async () => {
  await session('aal2', async () => {
    await pg.query('insert into public.clients(id,workspace_id,name,type) values ($1,$2,$3,$4)', [clientId, workspace, 'FT2 local client', 'COMPANY']);
    const result = await pg.query('select public.create_quotation_draft($1,null) as data', [clientId]);
    quote = result.rows[0].data.quotation.id;
    version = result.rows[0].data.initialVersion.id;
    await pg.query('insert into public.quotation_items(quotation_version_id,description,quantity,unit,unit_price,discount) values ($1,$2,2,$3,1250000,100000)', [version, 'FT2 local item', 'item']);
    assert.equal(Number((await pg.query('select subtotal from public.quotation_versions where id=$1', [version])).rows[0].subtotal), 2400000);
  });
});

test('direct Data API table privileges deny AAL1 reads and writes for every business table', async () => {
  const tables = (await pg.query("select tablename from pg_policies where policyname='owner_aal2_required' order by tablename")).rows.map(row => row.tablename);
  assert.equal(tables.length, 45);
  for (const aal of ['aal1', null]) {
    await session(aal, async () => {
      for (const table of tables) assert.equal(await pg.query(`select * from public.${table}`).then(result => result.rows.length, error => { assert.match(error.message, /permission denied/); return 0; }), 0, `${table} must deny ${aal ?? 'missing aal'}`);
      await reject('insert into public.clients(workspace_id,name,type) values ($1,$2,$3)', [workspace, 'Denied', 'COMPANY']);
      assert.equal((await pg.query('update public.quotation_versions set scope=$1 where id=$2 returning *', ['Denied', version])).rows.length, 0);
      assert.equal((await pg.query('delete from public.quotation_items where quotation_version_id=$1 returning *', [version])).rows.length, 0);
    });
  }
});

test('all direct business RPCs reject AAL1 and hidden issue implementation cannot be called', async () => {
  assert.equal((await pg.query("select has_function_privilege('service_role','private.issue_quotation_version_ft2_impl(uuid)','execute') as allowed")).rows[0].allowed, false);
  await session('aal1', async () => {
    await reject('select public.issue_quotation_version($1)', [version]);
    await reject('select private.issue_quotation_version_ft2_impl($1)', [version]);
    await reject('select public.create_quotation_draft($1,null)', [clientId], 'P0001');
    await reject('select public.create_quotation_version($1,$2)', [quote, version], 'P0001');
    await reject('select public.convert_inbound_to_lead($1,$2)', [clientId, 'Denied'], 'P0001');
  });
});

test('AAL2 does not remove existing workspace scoping', async () => {
  await session('aal2', async () => {
    assert.equal((await pg.query('select * from public.clients where id=$1', [otherClient])).rows.length, 0);
    assert.equal((await pg.query('select * from public.workspaces where id=$1', [otherWorkspace])).rows.length, 0);
    await reject('select public.create_quotation_draft($1,null)', [otherClient], 'P0001');
  });
});

test('AAL2 issue retry reuses number and audit while clone preserves immutable V1', async () => {
  await session('aal2', async () => {
    const first = (await pg.query('select public.issue_quotation_version($1) as data', [version])).rows[0].data;
    const retry = (await pg.query('select public.issue_quotation_version($1) as data', [version])).rows[0].data;
    assert.equal(first.version.status, 'ISSUED');
    assert.equal(first.quotation.quotation_number, retry.quotation.quotation_number);
    assert.equal((await pg.query("select * from public.audit_logs where action='ISSUE' and entity_id=$1", [version])).rows.length, 1);
    await reject('update public.quotation_versions set scope=$1 where id=$2', ['Denied', version], 'P0001');
    await reject('delete from public.quotation_items where quotation_version_id=$1', [version], 'P0001');
    const clone = (await pg.query('select public.create_quotation_version($1,$2) as data', [quote, version])).rows[0].data;
    version2 = clone.id;
    assert.equal(clone.version_number, 2);
    assert.equal(clone.status, 'DRAFT');
    assert.equal(Number(clone.subtotal), 2400000);
    await pg.query('update public.quotation_versions set scope=$1 where id=$2', ['V2 only', version2]);
    assert.notEqual((await pg.query('select scope from public.quotation_versions where id=$1', [version])).rows[0].scope, 'V2 only');
  });
});

test('revoking last factor denies stale AAL2, but leaves enrollment bootstrap accessible', async () => {
  await pg.exec('delete from auth.mfa_factors');
  await session('aal2', async () => {
    assert.equal((await pg.query('select * from public.quotations')).rows.length, 0);
    await reject('select public.issue_quotation_version($1)', [version2]);
    assert.equal((await pg.query('select public.get_owner_auth_context() as context')).rows[0].context.role, 'OWNER');
  });
  await pg.query('insert into auth.mfa_factors(user_id,status) values ($1,$2)', [owner, 'verified']);
});

test('disabled OWNER is denied even at AAL2', async () => {
  await pg.query("update public.user_profiles set status='DISABLED' where auth_user_id=$1", [owner]);
  await session('aal2', async () => {
    assert.equal((await pg.query('select public.get_owner_auth_context() as context')).rows[0].context, null);
    assert.equal((await pg.query('select * from public.quotations')).rows.length, 0);
    await reject('select public.issue_quotation_version($1)', [version2]);
  });
});

test('the applied foundation prevents creation of a workspace-less OWNER', async () => {
  await reject("update public.user_profiles set status='ACTIVE',workspace_id=null where auth_user_id=$1", [owner], '23502');
});

test.after(async () => { await pg.close(); });

test('the owner can switch the sign-in code off only with a fresh code, and on again', async () => {
  await pg.query("update public.user_profiles set status='ACTIVE' where auth_user_id=$1", [owner]);
  await pg.query("insert into auth.mfa_factors(user_id,status) values ($1,'verified')", [owner]);
  const at = async (claims, run) => {
    await pg.exec('set role authenticated');
    await pg.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: owner, ...claims })]);
    try { return await run(); } finally { await pg.exec('reset role'); }
  };
  const set = value => pg.query('select public.set_owner_mfa_required($1) v', [value]);
  const seen = async () => (await pg.query('select * from public.clients')).rows.length;
  const now = Math.floor(Date.now() / 1000), code = seconds => ({ aal: 'aal2', amr: [{ method: 'password', timestamp: now }, { method: 'totp', timestamp: now - seconds }] });
  await at({ aal: 'aal1', amr: [{ method: 'totp', timestamp: now }] }, () => reject('select public.set_owner_mfa_required(false)'));
  await at(code(3600), () => reject('select public.set_owner_mfa_required(false)', [], 'P0001'));
  await at({ aal: 'aal2' }, () => reject('select public.set_owner_mfa_required(false)', [], 'P0001'));
  await at({ aal: 'aal1' }, async () => assert.equal(await seen(), 0));
  await at(code(5), () => set(false));
  await at({ aal: 'aal1' }, async () => {
    assert.ok(await seen() > 0);
    assert.equal((await pg.query('select public.get_owner_auth_context() c')).rows[0].c.mfa_required, false);
    for (const table of ['workspaces', 'user_profiles', 'number_sequences', 'audit_logs']) assert.ok((await pg.query(`select 1 from public.${table}`)).rows.length > 0, table);
    // Where money is sent stays behind the code.
    await reject("insert into public.bank_accounts(workspace_id,bank_name,account_number,account_holder_name) values ($1,'Bank','1','X')", [workspace]);
    await reject('select * from private.owner_security');
  });
  await session('aal1', async () => assert.equal(await seen(), 0), other);
  await session('aal1', () => reject('select public.set_owner_mfa_required(true)'), other);
  await session(null, () => reject('select public.set_owner_mfa_required(true)'), owner, 'anon');
  await at({ aal: 'aal1' }, () => set(true));
  await at({ aal: 'aal1' }, async () => assert.equal(await seen(), 0));
  assert.deepEqual((await pg.query("select action from public.audit_logs where entity_type='owner_security' order by created_at")).rows.map(r => r.action), ['MFA_OFF', 'MFA_ON']);
});
