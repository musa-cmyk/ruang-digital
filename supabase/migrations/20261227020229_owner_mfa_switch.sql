-- RUANG DIGITAL — The OWNER decides whether signing in needs a code (asked on 27 December 2026)
-- On by default. Turning it off needs a code entered in the last 10 minutes, so an unlocked laptop is not enough.
-- Changing the business identity, bank accounts and workspace settings keeps asking for a code: those policies check the session itself.

create table private.owner_security (
  workspace_id uuid primary key references public.workspaces(id) on delete restrict,
  mfa_required boolean not null default true,
  updated_at timestamptz not null default now()
);
revoke all on table private.owner_security from public, anon, authenticated, service_role;

-- The name stays because every policy uses it: "this session may act as the OWNER".
create or replace function private.has_owner_aal2() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_profiles u
    where u.auth_user_id = (select auth.uid()) and u.role = 'OWNER' and u.status = 'ACTIVE' and u.workspace_id is not null
      and (
        (coalesce((select auth.jwt())->>'aal', '') = 'aal2' and exists (select 1 from auth.mfa_factors f where f.user_id = u.auth_user_id and f.status = 'verified'))
        or exists (select 1 from private.owner_security s where s.workspace_id = u.workspace_id and not s.mfa_required)
      )
  );
$$;

create or replace function public.get_owner_auth_context() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('role', u.role, 'status', u.status, 'workspace_id', u.workspace_id,
    'mfa_required', coalesce((select s.mfa_required from private.owner_security s where s.workspace_id = u.workspace_id), true))
  from public.user_profiles u
  where u.auth_user_id = (select auth.uid()) and u.role = 'OWNER' and u.status = 'ACTIVE' and u.workspace_id is not null;
$$;

create function public.set_owner_mfa_required(p_required boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_before boolean; v_code_at numeric;
begin
  if p_required is null then raise exception 'Choice is required.' using errcode = '22023'; end if;
  if not exists (select 1 from auth.mfa_factors where user_id = (select auth.uid()) and status = 'verified') then
    raise exception 'A verified authenticator is required.' using errcode = 'P0001';
  end if;
  if not p_required then
    select max((m->>'timestamp')::numeric) into v_code_at
    from jsonb_array_elements(case when jsonb_typeof((select auth.jwt())->'amr') = 'array' then (select auth.jwt())->'amr' else '[]'::jsonb end) m where m->>'method' = 'totp';
    if coalesce((select auth.jwt())->>'aal', '') <> 'aal2' or v_code_at is null or v_code_at < extract(epoch from now()) - 600 then
      raise exception 'A fresh code is required.' using errcode = 'P0001';
    end if;
  end if;
  v_before := coalesce((select mfa_required from private.owner_security where workspace_id = v_workspace), true);
  insert into private.owner_security (workspace_id, mfa_required) values (v_workspace, p_required)
  on conflict (workspace_id) do update set mfa_required = excluded.mfa_required, updated_at = now();
  if v_before <> p_required then
    insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
    values (v_workspace, (select auth.uid()), case when p_required then 'MFA_ON' else 'MFA_OFF' end, 'owner_security', v_workspace, jsonb_build_object('mfa_required', v_before), jsonb_build_object('mfa_required', p_required));
  end if;
  return p_required;
end;
$$;
revoke all on function public.set_owner_mfa_required(boolean) from public, anon, authenticated, service_role;
grant execute on function public.set_owner_mfa_required(boolean) to authenticated;
