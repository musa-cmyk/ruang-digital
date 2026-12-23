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
const create = (more = {}) => { const v = { client, quote: null, name: 'Situs', start: null, deadline: '2099-01-01', stages: ['Persiapan', 'Pengerjaan'], ...more }; return o('select public.create_project($1,$2,$3,null,$4,$5,$6)', [v.client, v.quote, v.name, v.start, v.deadline, v.stages]); };
const view = async id => (await run('select * from public.project_overview where id=$1', [id])).rows[0];
const stages = async id => (await run('select * from public.milestones where project_id=$1 order by sort_order', [id])).rows;
const status = (id, value, note = null) => o('select public.set_project_status($1,$2,$3)', [id, value, note]);
const task = (project, stage, value = 'TODO', more = {}) => o('insert into public.tasks(project_id,milestone_id,title,status,blocker_reason) values ($1,$2,$3,$4,$5) returning id', [project, stage, 'Tugas', value, more.reason ?? null]);

test('a new project starts planned with its stages and an audit record', async () => {
  const id = await create();
  assert.deepEqual((await stages(id)).map(row => row.name), ['Persiapan', 'Pengerjaan']);
  const row = await view(id);
  assert.deepEqual([row.status, row.progress, row.is_overdue, row.client_name], ['PLANNED', 0, false, 'Toko']);
  assert.equal(Number(await one("select count(*) from public.audit_logs where entity_id=$1 and action='CREATE'", [id])), 1);
  await fails(create({ stages: [] }), /1 and 20 stages/);
  await fails(create({ client: owner }), /client not found/);
  await fails(create({ start: '2099-02-01' }), /projects_dates/);
});

test('progress follows tasks and stage weight, never rounds up to done', async () => {
  const id = await create({ stages: ['A', 'B'] });
  const [a, b] = await stages(id);
  await task(id, a.id, 'DONE'); const open = await task(id, a.id); await task(id, a.id, 'CANCELLED');
  assert.equal((await view(id)).progress, 25);
  await run('update public.milestones set weight=3 where id=$1', [b.id]);
  assert.equal((await view(id)).progress, 12);
  await run('update public.milestones set is_done=true where id=$1', [b.id]);
  assert.equal((await view(id)).progress, 87);
  await run("update public.tasks set status='DONE' where id=$1", [open]);
  const row = await view(id);
  assert.deepEqual([row.progress, row.open_tasks, row.total_tasks], [100, 0, 2]);
  await task(id, b.id);
  assert.equal((await view(id)).progress, 25);
});

test('a project completes only when all work is done, then locks until reopened with a reason', async () => {
  const id = await create({ stages: ['A'] }); const [a] = await stages(id); const t = await task(id, a.id);
  await fails(status(id, 'COMPLETED'), /Finish all work/);
  await run("update public.tasks set status='DONE' where id=$1", [t]);
  await status(id, 'COMPLETED');
  await fails(task(id, a.id), /closed/); await fails(run("update public.tasks set title='x' where id=$1", [t]), /closed/);
  await fails(run('delete from public.tasks where id=$1', [t]), /closed/); await fails(run("update public.projects set name='x' where id=$1", [id]), /closed/);
  await fails(status(id, 'IN_PROGRESS'), /reason is required/);
  await status(id, 'IN_PROGRESS', 'Klien minta tambahan');
  await task(id, a.id);
});

test('waiting, blocked, paused and cancelled need a reason; bad statuses are refused', async () => {
  const id = await create();
  for (const value of ['WAITING_CLIENT', 'BLOCKED', 'ON_HOLD', 'CANCELLED']) await fails(status(id, value, ' '), /reason is required/);
  await fails(status(id, 'NONSENSE'), /projects_status_check/);
  await status(id, 'WAITING_CLIENT', 'Menunggu foto');
  await status(id, 'IN_PROGRESS');
  assert.equal((await view(id)).status_note, null);
  assert.equal(Number(await one("select count(*) from public.audit_logs where entity_id=$1 and action='STATUS_CHANGE'", [id])), 2);
});

test('lateness is derived and stops when closed; deadline changes are audited', async () => {
  const id = await create({ deadline: '2020-01-01' });
  assert.equal((await view(id)).is_overdue, true);
  await run("update public.projects set deadline='2099-01-01' where id=$1", [id]);
  assert.equal((await view(id)).is_overdue, false);
  assert.equal(Number(await one("select count(*) from public.audit_logs where entity_id=$1 and action='UPDATE'", [id])), 1);
  await run("update public.projects set deadline='2020-01-01' where id=$1", [id]);
  await status(id, 'CANCELLED', 'Batal');
  assert.equal((await view(id)).is_overdue, false);
});

test('tasks keep blocker reasons and completion times consistent', async () => {
  const id = await create(); const [a] = await stages(id);
  await fails(task(id, a.id, 'BLOCKED'), /tasks_blocker_reason/);
  const t = await task(id, a.id, 'BLOCKED', { reason: 'Menunggu akses' });
  const row = async () => (await run('select * from public.tasks where id=$1', [t])).rows[0];
  await run("update public.tasks set status='DONE' where id=$1", [t]);
  assert.equal((await row()).blocker_reason, null); assert.ok((await row()).completed_at);
  await run("update public.tasks set status='TODO' where id=$1", [t]);
  assert.equal((await row()).completed_at, null);
});

test('work stays inside its own project; stages with tasks cannot be deleted', async () => {
  const one_ = await create(); const two = await create(); const [a, b] = await stages(one_); const [other] = await stages(two);
  await fails(task(one_, other.id), /tasks_milestone_same_project/);
  await task(one_, a.id);
  await fails(run('delete from public.milestones where id=$1', [a.id]), /tasks_milestone_same_project/);
  await run('delete from public.milestones where id=$1', [b.id]);
  assert.equal((await stages(one_)).length, 1);
});

test('only the OWNER with MFA has access, and protected fields need the functions', async () => {
  const id = await create();
  for (const sql of ["update public.projects set status='COMPLETED'", 'update public.projects set client_id=client_id', 'delete from public.projects', "insert into public.projects(workspace_id,client_id,name) values ('" + ws + "','" + client + "','x')"]) await fails(run(sql), /permission denied/);
  for (const role of ['anon', 'service_role']) for (const table of ['projects', 'milestones', 'tasks', 'project_overview']) await fails(as(role, () => pg.query('select * from public.' + table)), /permission denied/);
  assert.equal((await as('authenticated', () => pg.query('select * from public.projects'), 'aal1')).rows.length, 0);
  assert.equal((await as('authenticated', () => pg.query('select * from public.tasks'), 'aal1')).rows.length, 0);
  await fails(as('authenticated', () => pg.query("select public.set_project_status($1,'IN_PROGRESS',null)", [id]), 'aal1'), /42501|AAL2/);
  await fails(as('anon', () => pg.query("select public.set_project_status($1,'IN_PROGRESS',null)", [id])), /permission denied/);
});

test('a project from a quotation needs an issued version of the same client', async () => {
  const quote = crypto.randomUUID(), version = crypto.randomUUID();
  await pg.query('insert into public.quotations(id,workspace_id,client_id) values ($1,$2,$3)', [quote, ws, client]);
  await pg.query("insert into public.quotation_versions(id,quotation_id,version_number,status) values ($1,$2,1,'DRAFT')", [version, quote]);
  await fails(create({ quote: version }), /Issued quotation not found/);
});
