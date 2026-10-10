-- RUANG DIGITAL — MIGRATION: 20260930000001_owner_authorization_schema.sql
-- Description: Foundation schema for single OWNER authorization and Row Level Security (RLS)
-- Requirements: BR-AUTH-001 (Single Owner Identity), BR-AUTH-004 (RLS Enforcement)

-- 1. Workspaces Foundation (minimum dependency for workspace-scoped entities)
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  currency char(3) not null default 'IDR',
  timezone text not null default 'Asia/Jakarta',
  locale text not null default 'id-ID',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Canonical user_profiles table
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete restrict,
  auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  name text not null,
  email text not null,
  role text not null default 'OWNER' check (role = 'OWNER'),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'DISABLED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Invariant: Exactly one active OWNER can exist in the system (BR-AUTH-001)
create unique index if not exists idx_user_profiles_single_active_owner
  on public.user_profiles (role)
  where (role = 'OWNER' and status = 'ACTIVE');

-- Index on auth_user_id for rapid identity lookups
create index if not exists idx_user_profiles_auth_user_id
  on public.user_profiles (auth_user_id);

-- 4. Enable Row Level Security (RLS) on all foundation tables (BR-AUTH-004)
alter table public.workspaces enable row level security;
alter table public.user_profiles enable row level security;

-- 5. Helper function: is_owner()
-- Evaluates whether the calling auth.uid() has an active OWNER profile.
-- Uses SECURITY DEFINER to avoid RLS recursion when queried in policies,
-- with explicit search_path = public for security.
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_profiles
    where auth_user_id = auth.uid()
      and role = 'OWNER'
      and status = 'ACTIVE'
  );
$$;

-- Grant execution to authenticated users only (deny public/anon)
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- 6. Row Level Security Policies for user_profiles
-- Self-lookup policy: User can view their own profile if active OWNER
-- (Direct equality on auth_user_id avoids any recursive call to is_owner())
create policy user_profiles_owner_select on public.user_profiles
  for select to authenticated
  using (auth.uid() = auth_user_id and role = 'OWNER' and status = 'ACTIVE');

-- Self-update policy: Active OWNER can update their own profile details
create policy user_profiles_owner_update on public.user_profiles
  for update to authenticated
  using (auth.uid() = auth_user_id and role = 'OWNER' and status = 'ACTIVE')
  with check (auth.uid() = auth_user_id and role = 'OWNER' and status = 'ACTIVE');

-- Note: NO INSERT policy is defined for authenticated or anon.
-- Self-registration is strictly disabled (BR-AUTH-001).
-- Initial OWNER creation is restricted to database seeding or direct administrative bootstrap.

-- 7. Row Level Security Policies for workspaces
create policy workspaces_owner_select on public.workspaces
  for select to authenticated
  using (public.is_owner());

create policy workspaces_owner_update on public.workspaces
  for update to authenticated
  using (public.is_owner())
  with check (public.is_owner());
