-- RUANG DIGITAL — MIGRATION: 20261004212500_client_communications_foundation.sql
-- Description: Foundation schema for CRM Client Communications domain
-- Requirements: MASTER_PRD.md §13 (Clients & Contacts / Client 360)
--               Database_Schema.md §1.8 (client_communications)
--               Business_Rules.md (Retention & Communication Log Integrity)

-- ============================================================================
-- 1. Table Definition: public.client_communications
-- ============================================================================
create table public.client_communications (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete restrict,
  project_id uuid null,
  lead_id uuid null,
  channel text not null check (trim(channel) <> ''),
  type text not null check (type in ('INBOUND', 'OUTBOUND')),
  summary text not null check (trim(summary) <> ''),
  follow_up_date date null,
  communication_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict
);

-- ============================================================================
-- 2. Deferred Relationships & Future Requirements
-- ============================================================================
-- FUTURE FK REQUIREMENT:
-- Columns project_id and lead_id are deferred foreign keys.
-- Once public.projects and public.leads tables are created in their respective domains,
-- a dedicated hardening migration MUST:
-- 1. Add foreign keys:
--    - project_id REFERENCES public.projects(id) ON DELETE SET NULL
--    - lead_id REFERENCES public.leads(id) ON DELETE SET NULL
-- 2. Enforce cross-client integrity: A communication record for client A MUST NOT
--    reference a project or lead belonging to client B.

-- ============================================================================
-- 3. Indexes
-- ============================================================================
-- Composite index covering FK client_id and chronological timeline queries (Client 360)
create index if not exists idx_client_communications_timeline
  on public.client_communications (client_id, communication_at desc);

-- Partial index for active follow-up queries per client
create index if not exists idx_client_communications_follow_up
  on public.client_communications (client_id, follow_up_date)
  where follow_up_date is not null;

-- Covering index for created_by foreign key to auth.users
create index if not exists idx_client_communications_created_by
  on public.client_communications (created_by);

-- ============================================================================
-- 4. Trusted Trigger: Row Identity Lock & DB-Managed Actor/Timestamps
-- ============================================================================
create or replace function private.set_client_communications_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
    new.communication_at := coalesce(new.communication_at, now());
    return new;
  elsif tg_op = 'UPDATE' then
    new.id := old.id;
    new.client_id := old.client_id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    -- Editable fields: project_id, lead_id, channel, type, summary, follow_up_date, communication_at
    return new;
  end if;
  return new;
end;
$$;

revoke all on function private.set_client_communications_identity() from public, anon, authenticated;

create trigger trg_client_communications_identity
  before insert or update on public.client_communications
  for each row
  execute function private.set_client_communications_identity();

-- ============================================================================
-- 5. Delete & Truncate Protection Guards (Append-Only Retention)
-- ============================================================================
create or replace function private.prevent_client_communications_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Direct deletion of client communications is strictly prohibited. Records are retention-protected.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_client_communications_delete() from public, anon, authenticated;

create trigger trg_client_communications_prevent_delete
  before delete on public.client_communications
  for each row
  execute function private.prevent_client_communications_delete();

create or replace function private.prevent_client_communications_truncate()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Truncation of client communications is strictly prohibited. Records are retention-protected.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_client_communications_truncate() from public, anon, authenticated;

create trigger trg_client_communications_prevent_truncate
  before truncate on public.client_communications
  for each statement
  execute function private.prevent_client_communications_truncate();

-- ============================================================================
-- 6. Row Level Security (RLS) — Workspace Isolation Derived via Parent Client
-- ============================================================================
alter table public.client_communications enable row level security;

create policy client_communications_owner_select on public.client_communications
  for select to authenticated
  using (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_communications.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy client_communications_owner_insert on public.client_communications
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_communications.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy client_communications_owner_update on public.client_communications
  for update to authenticated
  using (
    exists (
      select 1
      from public.clients c
      join public.user_profiles up
        on up.workspace_id = c.workspace_id
      where c.id = client_communications.client_id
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
      where c.id = client_communications.client_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

-- Note: No DELETE policy is defined since DELETE operations are strictly prohibited.

-- ============================================================================
-- 7. Table Grants & Privilege Lockdown
-- ============================================================================
revoke all on table public.client_communications from public, anon, authenticated;
grant select, insert, update on table public.client_communications to authenticated;
-- Note: DELETE, TRUNCATE, REFERENCES, and TRIGGER privileges are strictly withheld.
