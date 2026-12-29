-- RUANG DIGITAL — Native notifications of the control app (OWNER, 30 December 2026)
-- Each phone or laptop where the OWNER switched them on, and the one pair of keys that proves who sends.

create table private.push_keys (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  public_key text not null check (public_key ~ '^[A-Za-z0-9_-]{80,100}$'),
  private_key text not null check (private_key ~ '^[A-Za-z0-9_-]{40,50}$'),
  created_at timestamptz not null default now()
);
create table public.push_devices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  label text not null check (char_length(trim(label)) between 2 and 60),
  created_at timestamptz not null default now()
);
create index push_devices_workspace on public.push_devices (workspace_id, created_at desc);
alter table private.push_keys enable row level security;
alter table public.push_devices enable row level security;
create policy owner_aal2_required on public.push_devices as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy push_devices_owner on public.push_devices for all to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'))
  with check (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table private.push_keys from public, anon, authenticated, service_role;
revoke all on table public.push_devices from public, anon, authenticated, service_role;
grant select, delete on table public.push_devices to authenticated;

-- The first pair that is offered stays for good: a new one would silence every device.
create function public.ensure_push_keys(p_public text, p_private text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_public text;
begin
  if p_public is not null then insert into private.push_keys (workspace_id, public_key, private_key) values (v_workspace, p_public, p_private) on conflict (workspace_id) do nothing; end if;
  select k.public_key into v_public from private.push_keys k where k.workspace_id = v_workspace;
  return v_public;
end;
$$;

create function public.save_push_device(p_endpoint text, p_p256dh text, p_auth text, p_label text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_id uuid;
begin
  if not exists (select 1 from public.push_devices d where d.workspace_id = v_workspace and d.endpoint = p_endpoint) and (select count(*) from public.push_devices d where d.workspace_id = v_workspace) >= 10 then
    delete from public.push_devices where id = (select d.id from public.push_devices d where d.workspace_id = v_workspace order by d.created_at limit 1);
  end if;
  insert into public.push_devices (workspace_id, endpoint, p256dh, auth, label) values (v_workspace, p_endpoint, p_p256dh, p_auth, trim(p_label))
  on conflict (endpoint) do update set workspace_id = excluded.workspace_id, p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label returning id into v_id;
  return v_id;
end;
$$;

create function private.push_targets(p_workspace uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('keys', jsonb_build_object('public_key', k.public_key, 'private_key', k.private_key),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.push_devices d where d.workspace_id = p_workspace))
  from private.push_keys k where k.workspace_id = p_workspace;
$$;
-- For the site's server, which tells the OWNER about visitors.
create function public.get_push_targets() returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.push_targets((select min(up.workspace_id::text)::uuid from public.user_profiles up where up.role = 'OWNER' and up.status = 'ACTIVE' having count(distinct up.workspace_id) = 1));
$$;
-- For the OWNER's own try-out from the control app.
create function public.get_my_push_targets() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin return private.push_targets(private.require_owner_workspace()); end;
$$;
-- The push service said this device is gone.
create function public.forget_push_device(p_endpoint text) returns void
language sql security definer set search_path = '' as $$ delete from public.push_devices where endpoint = p_endpoint; $$;

revoke all on function public.ensure_push_keys(text, text), public.save_push_device(text, text, text, text), private.push_targets(uuid), public.get_push_targets(), public.get_my_push_targets(), public.forget_push_device(text) from public, anon, authenticated, service_role;
grant execute on function public.ensure_push_keys(text, text), public.save_push_device(text, text, text, text), public.get_my_push_targets() to authenticated;
grant execute on function public.get_push_targets(), public.forget_push_device(text) to service_role;
