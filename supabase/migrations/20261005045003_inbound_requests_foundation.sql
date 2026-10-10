-- RUANG DIGITAL — MIGRATION: 20261005044000_inbound_requests_foundation.sql
-- Description: Foundation schema for CRM Inbound Requests (Inbox) domain
-- Requirements: MASTER_PRD.md §13 (Intake & Inbound Requests)
--               Database_Schema.md §1.5 (inbound_requests)
--               Business_Rules.md (Module-Specific Invariants: Intake & Inbound)

-- ============================================================================
-- 1. Table Definition: public.inbound_requests
-- ============================================================================
create table public.inbound_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id)
    on delete restrict,
  source text not null
    check (
      source in (
        'WEBSITE',
        'RFQ',
        'WHATSAPP',
        'INSTAGRAM',
        'REFERRAL',
        'PHONE',
        'MEETING',
        'MANUAL'
      )
    ),
  sender_name text not null
    check (trim(sender_name) <> ''),
  sender_email text null
    check (
      sender_email is null
      or trim(sender_email) <> ''
    ),
  sender_phone text null
    check (
      sender_phone is null
      or trim(sender_phone) <> ''
    ),
  company_name text null,
  service_id uuid null,
  service_package_id uuid null,
  budget_range text null,
  message text not null
    check (trim(message) <> ''),
  raw_payload jsonb null,
  status text not null default 'NEW'
    check (
      status in (
        'NEW',
        'REVIEWED',
        'CONVERTED',
        'REJECTED',
        'ARCHIVED'
      )
    ),
  converted_client_id uuid null
    references public.clients(id)
    on delete set null,
  converted_lead_id uuid null,
  reviewed_at timestamptz null,
  reviewed_by uuid null
    references auth.users(id)
    on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint inbound_requests_converted_reference_check
    check (
      status <> 'CONVERTED'
      or
      (
        converted_client_id is not null
        or converted_lead_id is not null
      )
    )
);

-- ============================================================================
-- 2. Deferred Relationships & Future Requirements
-- ============================================================================
-- DEFERRED FOREIGN KEY RELATIONSHIPS:
-- Columns service_id, service_package_id, and converted_lead_id are deferred foreign keys.
-- In future hardening migrations when their target tables are implemented:
-- - converted_lead_id REFERENCES public.leads(id) ON DELETE SET NULL
-- - service_id REFERENCES public.services(id) ON DELETE SET NULL
-- - service_package_id REFERENCES public.service_packages(id) ON DELETE SET NULL
-- Cross-workspace integrity checks for leads will also be enforced once public.leads is created.

-- ============================================================================
-- 3. Indexes
-- ============================================================================
-- Filter queue by workspace and status
create index if not exists idx_inbound_requests_workspace_status
  on public.inbound_requests (workspace_id, status);

-- Chronological inbox listing per workspace
create index if not exists idx_inbound_requests_workspace_created_at
  on public.inbound_requests (workspace_id, created_at desc);

-- Covering index for converted_client_id foreign key
create index if not exists idx_inbound_requests_converted_client_id
  on public.inbound_requests (converted_client_id)
  where converted_client_id is not null;

-- Covering index for reviewed_by foreign key
create index if not exists idx_inbound_requests_reviewed_by
  on public.inbound_requests (reviewed_by)
  where reviewed_by is not null;

-- ============================================================================
-- 4. Trusted Lifecycle Trigger: State Initialization, Immutability & Provenance
-- ============================================================================
create or replace function private.set_inbound_request_lifecycle()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current_user uuid;
begin
  if tg_op = 'INSERT' then
    -- Enforce initial-only state
    new.status := 'NEW';
    new.reviewed_at := null;
    new.reviewed_by := null;
    new.converted_client_id := null;
    new.converted_lead_id := null;
    new.created_at := now();
    new.updated_at := now();
    return new;

  elsif tg_op = 'UPDATE' then
    -- Enforce immutable row identity, workspace scoping, and creation timestamp
    new.id := old.id;
    new.workspace_id := old.workspace_id;
    new.created_at := old.created_at;
    new.updated_at := now();

    -- Prohibit returning to initial-only status NEW
    if old.status <> 'NEW' and new.status = 'NEW' then
      raise exception 'Transition back to initial status NEW is strictly prohibited.'
        using errcode = 'P0001';
    end if;

    -- Handle Lifecycle & Review Provenance
    if old.status = 'NEW' and new.status = 'NEW' then
      -- Record remains NEW: force review metadata and conversion references to NULL
      new.reviewed_at := null;
      new.reviewed_by := null;
      new.converted_client_id := null;
      new.converted_lead_id := null;
    elsif old.status = 'NEW' and new.status <> 'NEW' then
      -- First exit from NEW: record DB-managed first-review provenance
      v_current_user := (select auth.uid());
      if v_current_user is null then
        raise exception 'Reviewing an inbound request requires an authenticated user identity.'
          using errcode = 'P0001';
      end if;

      new.reviewed_at := now();
      new.reviewed_by := v_current_user;
    else
      -- Record already reviewed: review provenance is permanently immutable
      new.reviewed_at := old.reviewed_at;
      new.reviewed_by := old.reviewed_by;
    end if;

    -- Validate cross-workspace client integrity
    if new.converted_client_id is not null then
      if not exists (
        select 1
        from public.clients c
        where c.id = new.converted_client_id
          and c.workspace_id = new.workspace_id
      ) then
        raise exception 'Cross-workspace integrity violation: converted client does not belong to the target workspace.'
          using errcode = 'P0001';
      end if;
    end if;

    return new;
  end if;

  return new;
end;
$$;

revoke all on function private.set_inbound_request_lifecycle() from public, anon, authenticated;

create trigger trg_inbound_requests_lifecycle
  before insert or update on public.inbound_requests
  for each row
  execute function private.set_inbound_request_lifecycle();

-- ============================================================================
-- 5. Delete & Truncate Protection Guards (Append-Only Retention)
-- ============================================================================
create or replace function private.prevent_inbound_requests_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Direct deletion of inbound requests is strictly prohibited. Use status REJECTED or ARCHIVED.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_inbound_requests_delete() from public, anon, authenticated;

create trigger trg_inbound_requests_prevent_delete
  before delete on public.inbound_requests
  for each row
  execute function private.prevent_inbound_requests_delete();

create or replace function private.prevent_inbound_requests_truncate()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Truncation of inbound requests is strictly prohibited.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_inbound_requests_truncate() from public, anon, authenticated;

create trigger trg_inbound_requests_prevent_truncate
  before truncate on public.inbound_requests
  for each statement
  execute function private.prevent_inbound_requests_truncate();

-- ============================================================================
-- 6. Row Level Security (RLS) — Direct Workspace Isolation
-- ============================================================================
alter table public.inbound_requests enable row level security;

create policy inbound_requests_owner_select on public.inbound_requests
  for select to authenticated
  using (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = inbound_requests.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy inbound_requests_owner_insert on public.inbound_requests
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = inbound_requests.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy inbound_requests_owner_update on public.inbound_requests
  for update to authenticated
  using (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = inbound_requests.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  )
  with check (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = inbound_requests.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

-- Note: No DELETE policy is defined since DELETE operations are strictly prohibited.

-- ============================================================================
-- 7. Table Grants & Privilege Lockdown
-- ============================================================================
revoke all on table public.inbound_requests from public, anon, authenticated;
grant select, insert, update on table public.inbound_requests to authenticated;
-- Note: DELETE, TRUNCATE, REFERENCES, and TRIGGER privileges are strictly withheld.

-- ============================================================================
-- 8. Public Intake Boundary Architecture (Batch 2.3A Implementation Notice)
-- ============================================================================
-- Direct table access for anon/public is strictly prohibited.
-- Public website submissions will be handled by a validated server-side intake handler
-- (Edge Function / API Route) with:
-- - Server-side payload validation and field allowlist/sanitization
-- - Forced workspace resolution and forced initial status 'NEW'
-- - Anti-abuse defenses: honeypot field validation and IP rate-limiting
-- - Note: CAPTCHA is NOT a canonical requirement.
