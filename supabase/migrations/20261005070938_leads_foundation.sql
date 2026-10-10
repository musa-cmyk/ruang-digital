-- RUANG DIGITAL — MIGRATION: 20261005051000_leads_foundation.sql
-- Description: Foundation schema for CRM Leads domain and Inbound Requests integration hardening
-- Requirements: MASTER_PRD.md §13 (Leads Pipeline / CRM)
--               Database_Schema.md §1.9 (leads)
--               Business_Rules.md (BR-LEAD-001 through BR-LEAD-006)

-- ============================================================================
-- 1. Table Definition: public.leads
-- ============================================================================
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id)
    on delete restrict,
  inbound_request_id uuid null
    references public.inbound_requests(id)
    on delete restrict,
  client_id uuid null
    references public.clients(id)
    on delete set null,
  title text not null
    check (trim(title) <> ''),
  contact_name text not null
    check (trim(contact_name) <> ''),
  contact_email text null
    check (contact_email is null or trim(contact_email) <> ''),
  contact_phone text null
    check (contact_phone is null or trim(contact_phone) <> ''),
  company_name text null,
  source text not null
    check (
      source in (
        'WEBSITE',
        'RFQ',
        'WHATSAPP',
        'REFERRAL',
        'INSTAGRAM',
        'PHONE',
        'MEETING',
        'MANUAL'
      )
    ),
  status text not null default 'NEW'
    check (
      status in (
        'NEW',
        'CONTACTED',
        'DISCUSSION',
        'QUALIFIED',
        'QUOTATION',
        'CONVERTED',
        'NOT_QUALIFIED',
        'LOST'
      )
    ),
  estimated_value numeric(18,2) null,
  follow_up_date date null,
  lost_reason text null,
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null
    references auth.users(id)
    on delete set null,
  updated_by uuid null
    references auth.users(id)
    on delete set null,
  archived_at timestamptz null,

  constraint leads_lost_reason_check
    check (
      status <> 'LOST'
      or (lost_reason is not null and trim(lost_reason) <> '')
    )
);

-- ============================================================================
-- 2. Indexes for Leads
-- ============================================================================
-- Pipeline and status filtering per workspace
create index if not exists idx_leads_workspace_status
  on public.leads (workspace_id, status);

-- Follow-up reminder queries per workspace
create index if not exists idx_leads_workspace_follow_up
  on public.leads (workspace_id, follow_up_date)
  where follow_up_date is not null;

-- Chronological lead listing per workspace
create index if not exists idx_leads_workspace_created_at
  on public.leads (workspace_id, created_at desc);

-- One-to-one optional relation: one inbound request produces at most one lead
create unique index if not exists idx_leads_inbound_request_id
  on public.leads (inbound_request_id)
  where inbound_request_id is not null;

-- Covering index for client_id foreign key
create index if not exists idx_leads_client_id
  on public.leads (client_id)
  where client_id is not null;

-- Covering index for created_by foreign key
create index if not exists idx_leads_created_by
  on public.leads (created_by)
  where created_by is not null;

-- Covering index for updated_by foreign key
create index if not exists idx_leads_updated_by
  on public.leads (updated_by)
  where updated_by is not null;

-- ============================================================================
-- 3. Trusted Trigger: Row Identity Lock, Timestamps & Cross-Workspace Integrity
-- ============================================================================
create or replace function private.set_leads_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current_user uuid;
begin
  if tg_op = 'INSERT' then
    v_current_user := (select auth.uid());
    new.created_at := now();
    new.updated_at := now();
    new.created_by := v_current_user;
    new.updated_by := v_current_user;

    -- Validate cross-workspace integrity for inbound_request_id
    if new.inbound_request_id is not null then
      if not exists (
        select 1
        from public.inbound_requests ir
        where ir.id = new.inbound_request_id
          and ir.workspace_id = new.workspace_id
      ) then
        raise exception 'Cross-workspace integrity violation: inbound request does not belong to the target workspace.'
          using errcode = 'P0001';
      end if;
    end if;

    -- Validate cross-workspace integrity for client_id
    if new.client_id is not null then
      if not exists (
        select 1
        from public.clients c
        where c.id = new.client_id
          and c.workspace_id = new.workspace_id
      ) then
        raise exception 'Cross-workspace integrity violation: client does not belong to the target workspace.'
          using errcode = 'P0001';
      end if;
    end if;

    return new;

  elsif tg_op = 'UPDATE' then
    v_current_user := (select auth.uid());
    -- Enforce immutable row identity, workspace scoping, provenance, and origin reference
    new.id := old.id;
    new.workspace_id := old.workspace_id;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.inbound_request_id := old.inbound_request_id;
    new.updated_at := now();
    new.updated_by := v_current_user;

    -- Validate cross-workspace integrity for client_id if updated
    if new.client_id is not null then
      if not exists (
        select 1
        from public.clients c
        where c.id = new.client_id
          and c.workspace_id = new.workspace_id
      ) then
        raise exception 'Cross-workspace integrity violation: client does not belong to the target workspace.'
          using errcode = 'P0001';
      end if;
    end if;

    return new;
  end if;

  return new;
end;
$$;

revoke all on function private.set_leads_identity() from public, anon, authenticated;

create trigger trg_leads_identity
  before insert or update on public.leads
  for each row
  execute function private.set_leads_identity();

-- ============================================================================
-- 4. Delete & Truncate Protection Guards (Retention Protection)
-- ============================================================================
create or replace function private.prevent_leads_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Direct deletion of leads is strictly prohibited. Records are retention-protected.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_leads_delete() from public, anon, authenticated;

create trigger trg_leads_prevent_delete
  before delete on public.leads
  for each row
  execute function private.prevent_leads_delete();

create or replace function private.prevent_leads_truncate()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Truncation of leads is strictly prohibited.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_leads_truncate() from public, anon, authenticated;

create trigger trg_leads_prevent_truncate
  before truncate on public.leads
  for each statement
  execute function private.prevent_leads_truncate();

-- ============================================================================
-- 5. Row Level Security (RLS) — Direct Workspace Isolation
-- ============================================================================
alter table public.leads enable row level security;

create policy leads_owner_select on public.leads
  for select to authenticated
  using (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = leads.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy leads_owner_insert on public.leads
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = leads.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

create policy leads_owner_update on public.leads
  for update to authenticated
  using (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = leads.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  )
  with check (
    exists (
      select 1
      from public.user_profiles up
      where up.workspace_id = leads.workspace_id
        and up.auth_user_id = (select auth.uid())
        and up.role = 'OWNER'
        and up.status = 'ACTIVE'
    )
  );

-- ============================================================================
-- 6. Table Grants & Privilege Lockdown
-- ============================================================================
revoke all on table public.leads from public, anon, authenticated;
grant select, insert, update on table public.leads to authenticated;
-- Note: DELETE, TRUNCATE, REFERENCES, and TRIGGER privileges are strictly withheld.

-- ============================================================================
-- 7. Integration Hardening: public.inbound_requests ↔ public.leads
-- ============================================================================
-- Add foreign key constraint for converted_lead_id now that public.leads exists
alter table public.inbound_requests
  add constraint inbound_requests_converted_lead_id_fkey
  foreign key (converted_lead_id)
  references public.leads(id)
  on delete set null;

-- Add covering index for converted_lead_id on public.inbound_requests
create index if not exists idx_inbound_requests_converted_lead_id
  on public.inbound_requests (converted_lead_id)
  where converted_lead_id is not null;

-- Harden set_inbound_request_lifecycle to validate cross-workspace converted_lead_id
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

    -- Validate cross-workspace lead integrity
    if new.converted_lead_id is not null then
      if not exists (
        select 1
        from public.leads l
        where l.id = new.converted_lead_id
          and l.workspace_id = new.workspace_id
      ) then
        raise exception 'Cross-workspace integrity violation: converted lead does not belong to the target workspace.'
          using errcode = 'P0001';
      end if;
    end if;

    return new;
  end if;

  return new;
end;
$$;

revoke all on function private.set_inbound_request_lifecycle() from public, anon, authenticated;
