// Turns a backup file into SQL for a NEW, empty Supabase project:  node tools/pulihkan.mjs cadangan.json > pulih.sql
// Then: psql "<address of the new project>" -v ON_ERROR_STOP=1 -1 -f pulih.sql
// The SQL stops by itself when the database already has a business in it, so it can never run over the live one.
// It holds client data: keep it out of this repository and delete it afterwards.
import { readFileSync } from 'node:fs';

const raw = readFileSync(process.argv[2], 'utf8');
const backup = JSON.parse(raw);
if (backup.aplikasi !== 'Ruang Digital' || backup.selesai !== true) throw new Error('Not a complete backup file.');
const text = (value) => `'${String(value).replaceAll("'", "''")}'`;
const json = (value) => `${text(JSON.stringify(value))}::jsonb`;
const out = (line) => process.stdout.write(`${line}\n`);

out("set timezone = 'UTC'; set standard_conforming_strings = on;");
out("do $$ begin if to_regclass('public.workspaces') is not null then raise exception 'This database is not empty. Use a new project.'; end if; end $$;");
// The login first, because the tables point to it. Its password is not in a backup: use "forgot password" in the new project.
for (const user of backup.akun) out(`insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', ${text(user.id)}, 'authenticated', 'authenticated', ${text(user.email)}, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at) values (${text(user.id)}, ${text(user.id)}, ${json({ sub: user.id, email: user.email, email_verified: true })}, 'email', now(), now());`);

out('create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);');
// No rows yet, so steps that fill in old rows have nothing to do; the rows come afterwards as they were.
for (const step of backup.migrasi) {
  out(`-- ${step.version} ${step.name ?? ''}`);
  for (const statement of step.statements ?? []) out(`${statement.trim().replace(/;?$/, '')}\n;`);
  out('reset search_path;');
  out(`insert into supabase_migrations.schema_migrations (version, name, statements) select ${text(step.version)}, ${text(step.name ?? '')}, array(select jsonb_array_elements_text(${json(step.statements ?? [])})) on conflict do nothing;`);
}
// The rows are read from the file by the database itself: JavaScript would round large numbers and drop the last zeros.
out(`create temporary table berkas_pulih as select ${text(raw)}::jsonb isi;`);
// Triggers and links between tables stay quiet while the rows go in: they were checked when the rows were first written.
out('set session_replication_role = replica;');
// Each table must end up with the same count and the same fingerprint as when the backup was made.
out(`do $do$ declare f jsonb; t record; v text; n bigint; m text; rows bigint := 0; begin select isi into f from berkas_pulih; for t in select key, value from jsonb_each(f->'isi') loop
  execute format('delete from %s', t.key::regclass);
  select string_agg(quote_ident(attname), ',' order by attnum) into v from pg_attribute where attrelid = t.key::regclass and attnum > 0 and not attisdropped and attgenerated = '';
  execute format('insert into %2$s (%1$s) overriding system value select %1$s from jsonb_populate_recordset(null::%2$s, $1)', v, t.key::regclass) using f->'data'->t.key;
  execute format('select count(*), md5(coalesce(string_agg(r::text, '''' order by r::text), '''')) from (select to_jsonb(x) r from %s x) s', t.key::regclass) into n, m;
  if n <> (t.value->>'baris')::bigint or m <> t.value->>'sidik' then raise exception 'Table % is not the same as in the backup.', t.key; end if;
  rows := rows + n;
end loop; raise notice 'PULIH: % baris, semua tabel sama.', rows; end $do$;`);
out('set session_replication_role = origin; drop table berkas_pulih;');
// Places for files; the files themselves are put back by the backup Worker ("pulihkan" in apps/website/cloudflare/backup.js).
for (const box of backup.wadah) out(`insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) select id, name, public, file_size_limit, allowed_mime_types from jsonb_populate_record(null::storage.buckets, ${json(box)}) on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;`);
