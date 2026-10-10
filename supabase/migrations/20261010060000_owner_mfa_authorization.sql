-- FT2 forward-only hardening. Prepare/test locally; OWNER approval is required
-- before applying to Ruang Digital Dev. Never replay the FT1/FT2 migrations.
-- Deploy this migration BEFORE the app switches its login bootstrap to the RPC.

create function private.has_owner_aal2()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt())->>'aal', '') = 'aal2'
    and exists (
      select 1 from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
        and workspace_id is not null
    )
    and exists (
      select 1 from auth.mfa_factors
      where user_id = (select auth.uid()) and status = 'verified'
    );
$$;
revoke all on function private.has_owner_aal2() from public, anon, authenticated;
grant execute on function private.has_owner_aal2() to authenticated;

-- AAL1 login/enrollment needs only this caller-bound authorization context.
-- No identifier argument, personal profile fields, business data, or secrets.
create function public.get_owner_auth_context()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('role', role, 'status', status, 'workspace_id', workspace_id)
  from public.user_profiles
  where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    and workspace_id is not null;
$$;
revoke all on function public.get_owner_auth_context() from public, anon, authenticated;
grant execute on function public.get_owner_auth_context() to authenticated;

-- Restrictive policies AND the existing workspace/ownership policies together.
-- All commands, including SELECT, are denied at AAL1 or after factor revocation.
-- The minimal bootstrap RPC above avoids a profile/enrollment deadlock.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'user_profiles', 'workspaces', 'business_profiles', 'bank_accounts', 'app_settings',
    'audit_logs', 'clients', 'client_contacts', 'client_communications',
    'inbound_requests', 'leads', 'number_sequences', 'services', 'service_packages',
    'service_package_features', 'quotations', 'quotation_versions', 'quotation_items'
  ] loop
    execute format(
      'create policy owner_aal2_required on public.%I as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()))',
      table_name
    );
  end loop;
end;
$$;

-- Preserve the exact FT2 locks, numbering, retry, immutability and audit behavior.
-- Relocate the applied implementation into the non-exposed private schema;
-- revoke all API roles and expose only a checked wrapper with the same signature.
alter function public.issue_quotation_version(uuid) set schema private;
alter function private.issue_quotation_version(uuid) rename to issue_quotation_version_ft2_impl;
revoke all on function private.issue_quotation_version_ft2_impl(uuid) from public, anon, authenticated, service_role;

create function public.issue_quotation_version(p_version_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.has_owner_aal2() then
    raise exception 'Active OWNER with verified AAL2 required.' using errcode = '42501';
  end if;
  return private.issue_quotation_version_ft2_impl(p_version_id);
end;
$$;
revoke all on function public.issue_quotation_version(uuid) from public, anon, authenticated;
grant execute on function public.issue_quotation_version(uuid) to authenticated;

-- Invoker draft/clone/conversion RPCs remain subject to the restrictive RLS.
-- Trusted private trigger functions keep their existing grants and invariants.
