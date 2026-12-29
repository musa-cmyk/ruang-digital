-- RUANG DIGITAL — BoxQu, the store room. Everything that can be looked at or taken home, and the keys of those who paid.

create table public.box_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  code text not null check (code ~ '^[A-Z]{1,4}-[0-9]{1,5}$'),
  kind text not null check (kind in ('TEMPLATE', 'UNDANGAN', 'JURNAL', 'APLIKASI', 'LAINNYA')),
  title text not null check (char_length(trim(title)) between 2 and 80),
  summary text null check (char_length(summary) <= 160),
  picture_path text null check (picture_path ~ '^[0-9a-f-]{36}\.(webp|jpg|png)$'),
  link text null check (link ~ '^(https://|/)[^\s]{1,400}$'),
  price integer null check (price between 1000 and 100000000),
  file_path text null check (file_path ~ '^[0-9a-f-]{36}\.[a-z0-9]{1,8}$'),
  file_name text null check (char_length(file_name) between 3 and 120),
  file_size bigint null check (file_size > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint box_items_code unique (workspace_id, code),
  constraint box_items_file check ((file_path is null) = (file_name is null) and (file_path is null) = (file_size is null))
);
comment on column public.box_items.is_published is 'Shown on the site as a card. Files of designs the site already shows by itself stay unpublished and only fill the keys.';
create index box_items_shown on public.box_items (created_at desc) where is_published;

create table public.box_keys (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  number integer not null check (number > 0),
  token text not null unique check (token ~ '^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$'),
  holder text not null check (char_length(trim(holder)) between 2 and 80),
  codes text[] not null default '{}' check (cardinality(codes) <= 500),
  all_templates boolean not null default false,
  is_closed boolean not null default false,
  downloads integer not null default 0,
  created_at timestamptz not null default now(),
  last_used_at timestamptz null,
  constraint box_keys_number unique (workspace_id, number),
  constraint box_keys_opens_something check (all_templates or cardinality(codes) > 0)
);
comment on column public.box_keys.all_templates is 'Also opens templates that are added later.';
create table private.box_tries (ip_hash text not null, tried_at timestamptz not null default now());
create index box_tries_recent on private.box_tries (ip_hash, tried_at desc);

alter table public.box_items enable row level security;
alter table public.box_keys enable row level security;
create policy owner_aal2_required on public.box_items as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy owner_aal2_required on public.box_keys as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy box_items_owner on public.box_items for all to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'))
  with check (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
create policy box_keys_owner on public.box_keys for all to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'))
  with check (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.box_items, public.box_keys from public, anon, authenticated, service_role;
revoke all on table private.box_tries from public, anon, authenticated, service_role;
grant select, delete, insert (workspace_id, code, kind, title, summary, picture_path, link, price, file_path, file_name, file_size, is_published),
  update (code, kind, title, summary, picture_path, link, price, file_path, file_name, file_size, is_published, updated_at) on table public.box_items to authenticated;
-- A key is made by the function below, so its number and code are never chosen by hand.
grant select, delete, update (holder, is_closed) on table public.box_keys to authenticated;

-- Twelve letters and digits without look-alikes: sixty random bits.
create function private.new_box_token() returns text
language plpgsql volatile set search_path = '' as $$
declare v bytea := uuid_send(gen_random_uuid()); v_text text := ''; i integer;
begin
  -- The bytes that hold the version of the uuid are left out.
  foreach i in array array[0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14] loop v_text := v_text || substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', get_byte(v, i) % 32 + 1, 1); end loop;
  return substr(v_text, 1, 4) || '-' || substr(v_text, 5, 4) || '-' || substr(v_text, 9, 4);
end;
$$;

create function public.create_box_key(p_holder text, p_codes text[], p_all_templates boolean, p_price numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid; v_number integer; v_token text; v_id uuid;
begin
  if not coalesce((select private.has_owner_aal2()), false) then raise exception 'Not allowed.' using errcode = '42501'; end if;
  select up.workspace_id into v_workspace from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE' limit 1;
  if v_workspace is null then raise exception 'Not allowed.' using errcode = '42501'; end if;
  if coalesce(p_price, 0) < 0 or coalesce(p_price, 0) > 100000000 then raise exception 'Invalid price.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('box_keys'), hashtext(v_workspace::text));
  select coalesce(max(k.number), 0) + 1 into v_number from public.box_keys k where k.workspace_id = v_workspace;
  v_token := private.new_box_token();
  insert into public.box_keys (workspace_id, number, token, holder, codes, all_templates)
  values (v_workspace, v_number, v_token, trim(p_holder), array(select distinct c from unnest(coalesce(p_codes, '{}')) c order by c), coalesce(p_all_templates, false)) returning id into v_id;
  if coalesce(p_price, 0) > 0 then
    insert into public.cash_entries (workspace_id, direction, entry_date, description, category, amount)
    values (v_workspace, 'IN', (now() at time zone 'Asia/Jakarta')::date, 'Kunci BoxQu nomor ' || v_number, 'PRODUCT_SALE', trunc(p_price));
  end if;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (v_workspace, (select auth.uid()), 'STATUS_CHANGE', 'box_keys', v_id, null, jsonb_build_object('name', 'Kunci BoxQu ' || v_number));
  return v_token;
end;
$$;

-- Cards for the site, a dozen at a time.
create function public.get_box(p_kind text, p_query text, p_offset integer, p_limit integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  with found as (
    select i.* from public.box_items i
    where i.is_published and (p_kind is null or i.kind = p_kind)
      and (coalesce(trim(p_query), '') = '' or position(lower(trim(p_query)) in lower(i.code || ' ' || i.title || ' ' || coalesce(i.summary, ''))) > 0))
  select jsonb_build_object('total', (select count(*) from found),
    'items', coalesce((select jsonb_agg(jsonb_build_object('code', f.code, 'kind', f.kind, 'title', f.title, 'summary', f.summary, 'picture', f.picture_path, 'link', f.link, 'price', f.price, 'ready', f.file_path is not null) order by f.created_at desc, f.code)
      from (select * from found order by created_at desc, code offset greatest(coalesce(p_offset, 0), 0) limit least(greatest(coalesce(p_limit, 12), 0), 48)) f), '[]'));
$$;

create function private.box_key(p_token text, p_ip text) returns public.box_keys
language plpgsql security definer set search_path = '' as $$
declare v public.box_keys;
begin
  delete from private.box_tries where tried_at < now() - interval '1 day';
  if (select count(*) from private.box_tries t where t.ip_hash = p_ip and t.tried_at > now() - interval '1 hour') >= 15 then raise exception 'Too many tries.' using errcode = 'P0001', hint = 'RATE_LIMITED'; end if;
  select * into v from public.box_keys where token = p_token and not is_closed;
  return v;
end;
$$;

-- What a key opens. Only things that are really in the room get a download.
create function public.open_box(p_token text, p_ip_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.box_keys;
begin
  begin v := private.box_key(p_token, p_ip_hash); exception when raise_exception then return jsonb_build_object('status', 'RATE_LIMITED'); end;
  if v.id is null then insert into private.box_tries (ip_hash) values (p_ip_hash); return jsonb_build_object('status', 'UNKNOWN'); end if;
  return jsonb_build_object('status', 'OK', 'holder', v.holder, 'number', v.number, 'all_templates', v.all_templates, 'codes', to_jsonb(v.codes),
    'items', coalesce((select jsonb_agg(jsonb_build_object('code', i.code, 'kind', i.kind, 'title', i.title, 'summary', i.summary, 'picture', i.picture_path, 'link', i.link, 'size', i.file_size, 'ready', i.file_path is not null) order by i.kind, i.title)
      from public.box_items i where i.workspace_id = v.workspace_id and (i.code = any (v.codes) or (v.all_templates and i.kind = 'TEMPLATE'))), '[]'));
end;
$$;

-- A published card without a price can be taken home by anyone. Everything else needs a key.
create function public.take_from_box(p_token text, p_code text, p_ip_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.box_keys; i public.box_items;
begin
  if p_token is null then
    delete from private.box_tries where tried_at < now() - interval '1 day';
    if (select count(*) from private.box_tries t where t.ip_hash = 'gratis:' || p_ip_hash and t.tried_at > now() - interval '1 hour') >= 30 then return jsonb_build_object('status', 'RATE_LIMITED'); end if;
    select * into i from public.box_items x where x.code = p_code and x.is_published and x.price is null and x.file_path is not null;
    if i.id is null then return jsonb_build_object('status', 'NOT_HERE'); end if;
    insert into private.box_tries (ip_hash) values ('gratis:' || p_ip_hash);
    return jsonb_build_object('status', 'OK', 'path', i.file_path, 'name', i.file_name);
  end if;
  begin v := private.box_key(p_token, p_ip_hash); exception when raise_exception then return jsonb_build_object('status', 'RATE_LIMITED'); end;
  if v.id is null then insert into private.box_tries (ip_hash) values (p_ip_hash); return jsonb_build_object('status', 'UNKNOWN'); end if;
  if v.downloads >= 500 then return jsonb_build_object('status', 'USED_UP'); end if;
  select * into i from public.box_items x where x.workspace_id = v.workspace_id and x.code = p_code and x.file_path is not null and (x.code = any (v.codes) or (v.all_templates and x.kind = 'TEMPLATE'));
  if i.id is null then return jsonb_build_object('status', 'NOT_HERE'); end if;
  update public.box_keys set downloads = downloads + 1, last_used_at = now() where id = v.id;
  return jsonb_build_object('status', 'OK', 'path', i.file_path, 'name', i.file_name);
end;
$$;

revoke all on function private.new_box_token(), private.box_key(text, text), public.create_box_key(text, text[], boolean, numeric), public.get_box(text, text, integer, integer), public.open_box(text, text), public.take_from_box(text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.create_box_key(text, text[], boolean, numeric) to authenticated;
grant execute on function public.get_box(text, text, integer, integer), public.open_box(text, text), public.take_from_box(text, text, text) to service_role;

-- The files lie in a closed bucket. A buyer gets an address that works for one minute.
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('boxqu', 'boxqu', false, 52428800, null) on conflict (id) do nothing;
  execute $p$create policy boxqu_files_select on storage.objects for select to authenticated using (bucket_id = 'boxqu' and (select private.has_owner_aal2()))$p$;
  execute $p$create policy boxqu_files_insert on storage.objects for insert to authenticated with check (bucket_id = 'boxqu' and (select private.has_owner_aal2()))$p$;
  execute $p$create policy boxqu_files_delete on storage.objects for delete to authenticated using (bucket_id = 'boxqu' and (select private.has_owner_aal2()))$p$;
end;
$$;
