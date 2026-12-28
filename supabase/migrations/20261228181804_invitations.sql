-- RUANG DIGITAL — Digital invitations that visitors fill in themselves. Free ones carry a mark; the others wait for the OWNER to confirm the payment.

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  number integer not null check (number > 0),
  submission_id uuid not null unique,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 6 and 60),
  edit_token text not null unique check (edit_token ~ '^[0-9a-f]{64}$'),
  kind text not null check (kind in ('NIKAH', 'ULTAH', 'AQIQAH', 'KHITAN', 'UMUM')),
  model text not null check (model ~ '^[a-z]{3,20}$'),
  plan text null check (plan in ('FREE', 'BASIC', 'PREMIUM', 'LUXURY')),
  wanted text not null check (wanted in ('FREE', 'BASIC', 'PREMIUM', 'LUXURY')),
  data jsonb not null check (jsonb_typeof(data) = 'object' and char_length(data::text) <= 12000),
  is_hidden boolean not null default false,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  activated_at timestamptz null,
  expires_at timestamptz null,
  constraint invitations_number unique (workspace_id, number),
  constraint invitations_live check ((plan is null) = (expires_at is null))
);
comment on column public.invitations.plan is 'What is live now. Null while a first payment is awaited.';
comment on column public.invitations.wanted is 'What the maker asked for. Differs from plan while a payment is awaited.';
create index invitations_recent on public.invitations (workspace_id, created_at desc);
create index invitations_visitor on public.invitations (ip_hash, created_at desc);

alter table public.invitations enable row level security;
create policy owner_aal2_required on public.invitations as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy invitations_owner on public.invitations for all to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'))
  with check (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.invitations from public, anon, authenticated, service_role;
-- The OWNER may hide or delete one, but cannot rewrite what a maker wrote. The edit link stays out of reach.
grant select (id, workspace_id, number, slug, kind, model, plan, wanted, data, is_hidden, created_at, updated_at, activated_at, expires_at), delete, update (is_hidden) on table public.invitations to authenticated;

create function private.invitation_days(p_plan text) returns integer
language sql immutable set search_path = '' as $$ select case p_plan when 'FREE' then 30 when 'BASIC' then 90 when 'PREMIUM' then 180 when 'LUXURY' then 365 end $$;

-- A new one without a token, a change with it. The same submission never makes two. is_new: worth telling the OWNER.
create function public.save_invitation(p_token text, p_submission uuid, p_kind text, p_model text, p_wanted text, p_slug text, p_data jsonb, p_ip_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.invitations; v_count integer; v_workspace uuid; v_new boolean := false; v_wanted text;
begin
  if coalesce(jsonb_typeof(p_data), '') <> 'object' or char_length(p_data::text) > 12000 or coalesce(p_wanted, '') not in ('FREE', 'BASIC') or coalesce(trim(p_ip_hash), '') = '' then
    raise exception 'Invalid invitation.' using errcode = '22023';
  end if;
  if p_token is not null then
    select * into v from public.invitations where edit_token = p_token for update;
    if v.id is null or v.expires_at < now() then return jsonb_build_object('status', 'UNKNOWN'); end if;
    if v.is_hidden then return jsonb_build_object('status', 'HIDDEN'); end if;
    v_wanted := v.wanted;
    -- What is already paid for is never lowered by the form.
    update public.invitations set model = p_model, data = p_data, updated_at = now(),
      wanted = case when private.invitation_days(p_wanted) >= coalesce(private.invitation_days(v.plan), 0) then p_wanted else v.plan end,
      plan = case when v.plan is null and p_wanted = 'FREE' then 'FREE' else v.plan end,
      expires_at = case when v.plan is null and p_wanted = 'FREE' then now() + make_interval(days => 30) else v.expires_at end
    where id = v.id returning * into v;
    v_new := v.wanted <> v_wanted and v.wanted is distinct from v.plan;
  else
    if p_submission is null or coalesce(p_slug, '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid invitation.' using errcode = '22023'; end if;
    select count(distinct workspace_id), min(workspace_id::text)::uuid into v_count, v_workspace from public.user_profiles where role = 'OWNER' and status = 'ACTIVE';
    if v_count <> 1 then raise exception 'Workspace is not ready.' using errcode = '55000'; end if;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('invitations:' || v_workspace::text, 0));
    select * into v from public.invitations where submission_id = p_submission;
    if v.id is null then
      if (select count(*) filter (where ip_hash = p_ip_hash) >= 6 or count(*) >= 200 from public.invitations where workspace_id = v_workspace and created_at > now() - interval '1 day') then
        return jsonb_build_object('status', 'RATE_LIMITED');
      end if;
      -- Names and addresses of guests of honour are not kept longer than needed.
      delete from public.invitations where expires_at < now() - interval '30 days' or (plan is null and updated_at < now() - interval '30 days');
      insert into public.invitations (workspace_id, number, submission_id, slug, edit_token, kind, model, plan, wanted, data, ip_hash, expires_at)
      values (v_workspace, (select coalesce(max(number), 0) + 1 from public.invitations where workspace_id = v_workspace), p_submission,
        left(p_slug, 44) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 5), replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
        p_kind, p_model, case p_wanted when 'FREE' then 'FREE' end, p_wanted, p_data, p_ip_hash, case p_wanted when 'FREE' then now() + interval '30 days' end)
      returning * into v;
      v_new := true;
    end if;
  end if;
  return jsonb_build_object('status', 'OK', 'token', v.edit_token, 'slug', v.slug, 'number', v.number, 'plan', v.plan, 'wanted', v.wanted, 'is_new', v_new);
end;
$$;

-- What a guest sees. Nothing about the maker, and nothing at all before it is live.
create function public.get_invitation(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when i.plan is null or i.is_hidden then jsonb_build_object('state', 'CLOSED') when i.expires_at < now() then jsonb_build_object('state', 'EXPIRED')
    else jsonb_build_object('state', 'LIVE', 'kind', i.kind, 'model', i.model, 'plan', i.plan, 'data', i.data) end
  from public.invitations i where i.slug = p_slug;
$$;

-- What the maker sees behind the edit link, with the QRIS of the business while a payment is awaited.
create function public.get_invitation_form(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('slug', i.slug, 'number', i.number, 'kind', i.kind, 'model', i.model, 'plan', i.plan, 'wanted', i.wanted, 'data', i.data, 'expires_at', i.expires_at,
    'state', case when i.is_hidden then 'HIDDEN' when i.expires_at < now() then 'EXPIRED' else 'OPEN' end,
    'qris', case when i.wanted is distinct from i.plan then (select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider = 'QRIS') end)
  from public.invitations i where i.edit_token = p_token;
$$;

-- The OWNER has seen the money. The time starts now, and the sale is written in the cash book.
create function public.activate_invitation(p_id uuid, p_price numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.invitations;
begin
  if not coalesce((select private.has_owner_aal2()), false) then raise exception 'Not allowed.' using errcode = '42501'; end if;
  select i.* into v from public.invitations i join public.user_profiles up on up.workspace_id = i.workspace_id and up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE' where i.id = p_id for update of i;
  if v.id is null then return 'UNKNOWN'; end if;
  if v.plan is not distinct from v.wanted then return 'ALREADY'; end if;
  update public.invitations set plan = v.wanted, activated_at = now(), expires_at = now() + make_interval(days => private.invitation_days(v.wanted)) where id = v.id;
  if p_price > 0 then
    insert into public.cash_entries (workspace_id, direction, entry_date, description, category, amount)
    values (v.workspace_id, 'IN', (now() at time zone 'Asia/Jakarta')::date, 'Undangan digital U-' || v.number, 'PRODUCT_SALE', trunc(p_price));
  end if;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (v.workspace_id, (select auth.uid()), 'STATUS_CHANGE', 'invitations', v.id, jsonb_build_object('plan', v.plan), jsonb_build_object('plan', v.wanted, 'name', 'U-' || v.number));
  return 'OK';
end;
$$;

revoke all on function private.invitation_days(text), public.save_invitation(text, uuid, text, text, text, text, jsonb, text), public.get_invitation(text), public.get_invitation_form(text), public.activate_invitation(uuid, numeric) from public, anon, authenticated, service_role;
grant execute on function public.save_invitation(text, uuid, text, text, text, text, jsonb, text), public.get_invitation(text), public.get_invitation_form(text) to service_role;
grant execute on function public.activate_invitation(uuid, numeric) to authenticated;
