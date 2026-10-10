-- RUANG DIGITAL — MIGRATION: 20261004100000_clients_foundation.sql
-- Description: Foundation schema for CRM Clients domain
-- Requirements: MASTER_PRD.md §13 (Clients & Contacts)
--               Business_Rules.md §1 (BR-CLI-001 through BR-CLI-006)
--               Database_Schema.md §1.2-1.9, §2 (CRM Schema Map)

-- ============================================================================
-- 1. Table Definition: public.clients
-- ============================================================================
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  name text not null check (trim(name) <> ''),
  type text not null check (type in ('INDIVIDUAL', 'COMPANY', 'ORGANIZATION')),
  email text null check (email is null or trim(email) <> ''),
  phone text null check (phone is null or trim(phone) <> ''),
  address text null,
  tax_id text null,
  notes text null,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'ARCHIVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null references auth.users(id) on delete set null,
  updated_by uuid null references auth.users(id) on delete set null,
  archived_at timestamptz null,

  -- Invariant: ACTIVE status must have NULL archived_at; ARCHIVED status must have non-null archived_at
  constraint chk_clients_archive_consistency check (
    (status = 'ACTIVE' and archived_at is null) or
    (status = 'ARCHIVED' and archived_at is not null)
  )
);

-- ============================================================================
-- 2. Indexes for Query Performance and Workspace Scoping
-- ============================================================================
create index if not exists idx_clients_workspace_id
  on public.clients (workspace_id);

create index if not exists idx_clients_workspace_status
  on public.clients (workspace_id, status);

create index if not exists idx_clients_workspace_name
  on public.clients (workspace_id, lower(name));

create index if not exists idx_clients_workspace_email
  on public.clients (workspace_id, lower(email))
  where email is not null;

create index if not exists idx_clients_workspace_created_at
  on public.clients (workspace_id, created_at desc);

-- ============================================================================
-- 3. Trusted Functions: Actor Auditing, Timestamps & Archival Lifecycle
--    Uses SECURITY INVOKER with fixed search_path = ''
-- ============================================================================
create or replace function private.set_clients_audit_and_archive()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_auth_uid uuid;
begin
  v_auth_uid := (select auth.uid());

  if tg_op = 'INSERT' then
    new.created_by := v_auth_uid;
    new.updated_by := v_auth_uid;
    new.created_at := now();
    new.updated_at := now();

    if new.status = 'ARCHIVED' then
      new.archived_at := now();
    else
      new.archived_at := null;
    end if;

    return new;

  elsif tg_op = 'UPDATE' then
    -- Lock row identity and workspace scoping permanently
    new.id := old.id;
    new.workspace_id := old.workspace_id;

    -- Guarantee immutability of creation provenance
    new.created_by := old.created_by;
    new.created_at := old.created_at;

    new.updated_by := v_auth_uid;
    new.updated_at := now();

    -- Status Transition Lifecycle
    if new.status = 'ARCHIVED' and old.status = 'ACTIVE' then
      new.archived_at := now();
    elsif new.status = 'ACTIVE' and old.status = 'ARCHIVED' then
      new.archived_at := null;
    elsif new.status = 'ARCHIVED' then
      new.archived_at := coalesce(old.archived_at, now());
    else
      new.archived_at := null;
    end if;

    return new;
  end if;

  return new;
end;
$$;

revoke all on function private.set_clients_audit_and_archive() from public, anon, authenticated;

create trigger trg_clients_audit_and_archive
  before insert or update on public.clients
  for each row
  execute function private.set_clients_audit_and_archive();

-- ============================================================================
-- 4. Hard-Delete Protection Guards (BR-CLI-001)
-- ============================================================================
create or replace function private.prevent_clients_hard_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Hard-delete of clients is strictly prohibited. Clients must be archived instead (BR-CLI-001).';
end;
$$;

revoke all on function private.prevent_clients_hard_delete() from public, anon, authenticated;

create trigger trg_clients_prevent_delete
  before delete on public.clients
  for each row
  execute function private.prevent_clients_hard_delete();

create or replace function private.prevent_clients_truncate()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'TRUNCATE operation on clients table is strictly prohibited (BR-CLI-001, BR-AUD-001).';
end;
$$;

revoke all on function private.prevent_clients_truncate() from public, anon, authenticated;

create trigger trg_clients_prevent_truncate
  before truncate on public.clients
  for each statement
  execute function private.prevent_clients_truncate();

-- ============================================================================
-- 5. Row Level Security (RLS) — Workspace-Scoped Active OWNER Only
-- ============================================================================
alter table public.clients enable row level security;

create policy clients_owner_select on public.clients
  for select to authenticated
  using (
    workspace_id in (
      select up.workspace_id
      from public.user_profiles up
      where up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy clients_owner_insert on public.clients
  for insert to authenticated
  with check (
    workspace_id in (
      select up.workspace_id
      from public.user_profiles up
      where up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy clients_owner_update on public.clients
  for update to authenticated
  using (
    workspace_id in (
      select up.workspace_id
      from public.user_profiles up
      where up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  )
  with check (
    workspace_id in (
      select up.workspace_id
      from public.user_profiles up
      where up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

-- ============================================================================
-- 6. Table Grants & Privilege Lockdown
-- ============================================================================
revoke all on table public.clients from public, anon, authenticated;
grant select, insert, update on table public.clients to authenticated;
-- Note: DELETE and TRUNCATE privileges are deliberately not granted to anyone.
