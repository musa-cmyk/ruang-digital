-- RUANG DIGITAL — MIGRATION: 20261004153000_client_contacts_foundation.sql
-- Description: Foundation schema for CRM Client Contacts domain
-- Requirements: MASTER_PRD.md §13 (Clients & Contacts)
--               Database_Schema.md §1.7 (client_contacts)
--               Business_Rules.md (BR-CLI-001 through BR-CLI-006)

-- ============================================================================
-- 1. Table Definition: public.client_contacts
-- ============================================================================
create table public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  name text not null check (trim(name) <> ''),
  position text null,
  email text null check (email is null or trim(email) <> ''),
  phone text null check (phone is null or trim(phone) <> ''),
  is_primary boolean not null default false,
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. Indexes: Covering FK and Invariant Partial Unique Index
-- ============================================================================
-- Covering index for foreign key lookup and listing contacts per client
create index if not exists idx_client_contacts_client_id
  on public.client_contacts (client_id);

-- Enforce invariant: At most one primary contact per client (zero is allowed)
create unique index if not exists idx_client_contacts_primary
  on public.client_contacts (client_id)
  where is_primary = true;

-- ============================================================================
-- 3. Trusted Trigger: Row Identity Lock & DB-Managed Timestamps
--    Uses SECURITY INVOKER with fixed search_path = ''
-- ============================================================================
create or replace function private.set_client_contacts_timestamps_and_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.updated_at := now();
    return new;
  elsif tg_op = 'UPDATE' then
    -- Lock row identity and parent relationship permanently
    new.id := old.id;
    new.client_id := old.client_id;

    -- Guarantee creation provenance immutability and db-managed update timestamp
    new.created_at := old.created_at;
    new.updated_at := now();
    return new;
  end if;
  return new;
end;
$$;

revoke all on function private.set_client_contacts_timestamps_and_identity() from public, anon, authenticated;

create trigger trg_client_contacts_timestamps_and_identity
  before insert or update on public.client_contacts
  for each row
  execute function private.set_client_contacts_timestamps_and_identity();

-- ============================================================================
-- 4. Row Level Security (RLS) — Workspace Isolation Derived via Parent Client
-- ============================================================================
alter table public.client_contacts enable row level security;

create policy client_contacts_owner_select on public.client_contacts
  for select to authenticated
  using (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_contacts.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy client_contacts_owner_insert on public.client_contacts
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_contacts.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy client_contacts_owner_update on public.client_contacts
  for update to authenticated
  using (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_contacts.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  )
  with check (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_contacts.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy client_contacts_owner_delete on public.client_contacts
  for delete to authenticated
  using (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_contacts.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

-- ============================================================================
-- 5. Table Grants & Privilege Lockdown
-- ============================================================================
revoke all on table public.client_contacts from public, anon, authenticated;
grant select, insert, update, delete on table public.client_contacts to authenticated;
-- Note: TRUNCATE, REFERENCES, and TRIGGER privileges are strictly withheld.
