-- RUANG DIGITAL — MIGRATION: 20261001142124_owner_authorization_hardening.sql
-- Description: Hardens OWNER authorization architecture, moves SECURITY DEFINER helper to private schema,
--              enforces workspace scoping, optimizes auth.uid() statement evaluation, and aligns indexes & nullability.
-- Requirements: BR-AUTH-001 (Single Owner Identity), BR-AUTH-004 (RLS Enforcement), Database_Schema.md Section 1.5

-- 1. Create isolated internal schema for security helpers (not exposed to PostgREST Data API)
create schema if not exists private;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- 2. Hardened internal helper: private.is_owner()
-- Evaluates whether the calling auth.uid() has an active OWNER profile.
-- Uses SECURITY DEFINER with fixed search_path = '' and fully qualified object names.
create or replace function private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_profiles
    where auth_user_id = (select auth.uid())
      and role = 'OWNER'
      and status = 'ACTIVE'
  );
$$;

revoke all on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;

-- 3. Replace workspaces policies with scoped access to the OWNER's own workspace
-- (Per MASTER_PRD.md Module 10 — Authentication & Owner Profile and packages/types UserProfileIdentity binding)
drop policy if exists workspaces_owner_select on public.workspaces;
drop policy if exists workspaces_owner_update on public.workspaces;

create policy workspaces_owner_select on public.workspaces
  for select to authenticated
  using (
    id in (
      select up.workspace_id
      from public.user_profiles up
      where up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy workspaces_owner_update on public.workspaces
  for update to authenticated
  using (
    id in (
      select up.workspace_id
      from public.user_profiles up
      where up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  )
  with check (
    id in (
      select up.workspace_id
      from public.user_profiles up
      where up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

-- 4. Remove exposed public helper function now that all policies have migrated
drop function if exists public.is_owner();

-- 5. Optimize user_profiles policies with stable (select auth.uid()) evaluation
drop policy if exists user_profiles_owner_select on public.user_profiles;
drop policy if exists user_profiles_owner_update on public.user_profiles;

create policy user_profiles_owner_select on public.user_profiles
  for select to authenticated
  using (
    (select auth.uid()) = auth_user_id
    and role = 'OWNER'
    and status = 'ACTIVE'
  );

create policy user_profiles_owner_update on public.user_profiles
  for update to authenticated
  using (
    (select auth.uid()) = auth_user_id
    and role = 'OWNER'
    and status = 'ACTIVE'
  )
  with check (
    (select auth.uid()) = auth_user_id
    and role = 'OWNER'
    and status = 'ACTIVE'
  );

-- 6. Add index on foreign key user_profiles(workspace_id)
create index if not exists idx_user_profiles_workspace_id
  on public.user_profiles (workspace_id);

-- 7. Remove redundant duplicate index on auth_user_id (covered by UNIQUE constraint index)
drop index if exists public.idx_user_profiles_auth_user_id;

-- 8. Enforce workspace_id NOT NULL per Database_Schema.md Section 1.5 & UserProfileIdentity
alter table public.user_profiles
  alter column workspace_id set not null;
