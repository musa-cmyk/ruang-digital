-- RUANG DIGITAL — Automatic backup (OWNER, 2 January 2027)
-- The backup Worker on Cloudflare asks for these three through the site's Worker. Nobody else can call them.

-- Every table of the business in one file, read in one moment. A table made later is in it by itself.
-- Left out on purpose, and named in the file: the Gmail app password, the keys that send notifications, and the short-lived marks against spam.
create function private.backup_tables() returns table (place text, listed regclass)
language sql stable set search_path = '' as $$
  select n.nspname || '.' || c.relname, c.oid::regclass
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind = 'r'
    and n.nspname || '.' || c.relname not in ('private.mail_accounts', 'private.push_keys', 'public.push_devices', 'private.box_tries', 'private.site_visit_seen')
  order by 1;
$$;

create function public.take_backup() returns json
language plpgsql stable security definer set search_path = '' set timezone = 'UTC' as $$
declare t record; v_rows text; v_count bigint; v_mark text; v_total bigint := 0; v_data text[] := '{}'; v_marks text[] := '{}';
begin
  for t in select * from private.backup_tables() loop
    execute format('select coalesce(json_agg(r order by r::text), ''[]'')::text, count(*), md5(coalesce(string_agg(r::text, '''' order by r::text), '''')) from (select to_jsonb(x) r from %s x) s', t.listed) into v_rows, v_count, v_mark;
    v_data := v_data || (to_json(t.place)::text || ':' || v_rows);
    v_marks := v_marks || (to_json(t.place)::text || ':' || json_build_object('baris', v_count, 'sidik', v_mark)::text);
    v_total := v_total + v_count;
  end loop;
  -- "selesai" comes last, so a file that was cut off is recognised.
  return ('{"aplikasi":"Ruang Digital","versi":1,"dibuat":' || to_json(now())::text || ',"baris":' || v_total
    || ',"tidak_ikut":["private.mail_accounts","private.push_keys","public.push_devices","private.box_tries","private.site_visit_seen","kata sandi login"]'
    || ',"isi":{' || array_to_string(v_marks, ',') || '},"data":{' || array_to_string(v_data, ',') || '}'
    || ',"akun":' || (select coalesce(json_agg(json_build_object('id', u.id, 'email', u.email)), '[]')::text from auth.users u)
    || ',"wadah":' || (select coalesce(json_agg(to_jsonb(b)), '[]')::text from storage.buckets b)
    || ',"migrasi":' || (select coalesce(json_agg(json_build_object('version', m.version, 'name', m.name, 'statements', m.statements) order by m.version), '[]')::text from supabase_migrations.schema_migrations m)
    || ',"selesai":true}')::json;
end;
$$;

-- What is in storage: place, name, fingerprint, size and kind of every file.
create function public.list_backup_files() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  return (select coalesce(json_agg(json_build_object('b', o.bucket_id, 'n', o.name, 'e', trim(both '"' from o.metadata->>'eTag'), 's', (o.metadata->>'size')::bigint, 't', o.metadata->>'mimetype', 'c', o.metadata->>'cacheControl') order by o.bucket_id, o.name), '[]')
  from storage.objects o where o.metadata ? 'eTag');
end;
$$;

-- Puts a backup file back into temporary tables beside the real ones, which it never touches, and compares every row. The temporary ones are gone when it ends.
create function public.try_backup(jsonb) returns jsonb
language plpgsql security definer set search_path = '' set timezone = 'UTC' as $$
declare t record; v_columns text; v_count bigint; v_mark text; v_tables integer := 0; v_rows bigint := 0; v_wrong text[] := '{}';
begin
  if $1->'selesai' is distinct from 'true'::jsonb then return jsonb_build_object('status', 'BROKEN', 'salah', jsonb_build_array('berkasnya terpotong')); end if;
  for t in select e.key place, e.value known from jsonb_each($1->'isi') e loop
    begin
      if to_regclass(t.place) is null then raise exception 'missing'; end if;
      execute format('create temporary table uji_pulih (like %s including defaults including generated including constraints including indexes) on commit drop', t.place::regclass);
      select string_agg(quote_ident(a.attname), ',' order by a.attnum) into v_columns from pg_catalog.pg_attribute a where a.attrelid = t.place::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = '';
      execute format('insert into pg_temp.uji_pulih (%1$s) overriding system value select %1$s from jsonb_populate_recordset(null::%2$s, $1)', v_columns, t.place::regclass) using $1->'data'->t.place;
      select count(*), md5(coalesce(string_agg(s.r::text, '' order by s.r::text), '')) into v_count, v_mark from (select to_jsonb(x) r from pg_temp.uji_pulih x) s;
      drop table pg_temp.uji_pulih;
      if v_count <> (t.known->>'baris')::bigint or v_mark <> t.known->>'sidik' then raise exception 'different'; end if;
      v_tables := v_tables + 1; v_rows := v_rows + v_count;
    exception when others then v_wrong := v_wrong || t.place;
    end;
  end loop;
  return jsonb_build_object('status', case when v_wrong = '{}' and v_tables > 0 then 'OK' else 'BROKEN' end, 'tabel', v_tables, 'baris', v_rows, 'salah', to_jsonb(v_wrong));
end;
$$;

revoke all on function private.backup_tables(), public.take_backup(), public.list_backup_files(), public.try_backup(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.take_backup(), public.list_backup_files(), public.try_backup(jsonb) to service_role;
