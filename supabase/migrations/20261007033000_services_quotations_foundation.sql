-- RUANG DIGITAL — MIGRATION: 20261007033000_services_quotations_foundation.sql
-- Description: Foundation schema for Services Catalog, Service Packages, Features, Quotations, Versions, Items, Number Sequences, and Inbound Foreign Key Hardening
-- Requirements: BATCH 3.FT1, BATCH 3.FT1A, BATCH 3.FT1B & BATCH 3.FT1C
--   1. public.number_sequences & private.allocate_document_number() (inaccessible for direct authenticated update/execute; FT2 official issuance requires a trusted SECURITY DEFINER RPC with OWNER validation, workspace check, row lock, atomic status/number update)
--   2. public.services & lifecycle/immutability/delete guards
--   3. public.service_packages & lifecycle/immutability/delete guards
--   4. public.service_package_features & dependent cascading
--   5. Inbound requests FK hardening (service_id, service_package_id) & integrity triggers (preserving converted_lead integrity & preventing workspace spoofing)
--   6. public.quotations, private.assign_quotation_number() & transaction-local guard preventing manual quotation number injection
--   7. public.quotation_versions & commercial content immutability trigger (DB-derived subtotal, blocking non-DRAFT -> DRAFT bypass, initial DRAFT)
--   8. public.quotation_items (SECURITY DEFINER sync trigger with null-safe fail-closed active OWNER and workspace check, FOR UPDATE row locking preventing concurrent subtotal drift)
--   9. Atomic quotation draft creation RPC: public.create_quotation_draft() and atomic version clone RPC: public.create_quotation_version() (null-safe fail-closed active OWNER authorization)
--  10. Strict RLS policies for active workspace OWNER
--  11. Least-privilege table grants: revoke all from public/anon/authenticated and grant specific privileges only to authenticated

-- ============================================================================
-- 1. NUMBER SEQUENCES & DOCUMENT NUMBER ALLOCATOR
-- ============================================================================

create table if not exists public.number_sequences (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id)
    on delete restrict,
  sequence_key text not null
    check (trim(sequence_key) <> ''),
  prefix text not null
    check (trim(prefix) <> ''),
  next_value bigint not null default 1
    check (next_value > 0),
  padding smallint not null default 4
    check (padding between 1 and 12),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint number_sequences_workspace_key_unique unique (workspace_id, sequence_key)
);

-- Seed default QUOTATION sequence for all existing workspaces
insert into public.number_sequences (workspace_id, sequence_key, prefix, next_value, padding)
select id, 'QUOTATION', 'QT-', 1, 4
from public.workspaces
on conflict (workspace_id, sequence_key) do nothing;

-- Allocator function: atomic, never MAX()+1, never reuse/decrement, FOR UPDATE
create or replace function private.allocate_document_number(
  p_workspace_id uuid,
  p_sequence_key text
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_seq_id uuid;
  v_prefix text;
  v_current_val bigint;
  v_padding smallint;
begin
  select id, prefix, next_value, padding
    into v_seq_id, v_prefix, v_current_val, v_padding
  from public.number_sequences
  where workspace_id = p_workspace_id
    and sequence_key = p_sequence_key
  for update;

  if not found then
    raise exception 'Number sequence % not configured for workspace %', p_sequence_key, p_workspace_id
      using errcode = 'P0001';
  end if;

  update public.number_sequences
  set next_value = next_value + 1,
      updated_at = now()
  where id = v_seq_id;

  return v_prefix || lpad(v_current_val::text, v_padding, '0');
end;
$$;

revoke all on function private.allocate_document_number(uuid, text) from public, anon, authenticated;

-- NOTE [FT1B / FT2 Numbering Foundation Architecture]:
-- public.number_sequences is inaccessible for direct authenticated INSERT/UPDATE/DELETE.
-- private.allocate_document_number() is strictly revoked from public, anon, and authenticated.
-- Official quotation issuance (FT2) requires a dedicated, trusted SECURITY DEFINER RPC with:
--   1. Authenticated session check & caller active OWNER role validation in caller workspace
--   2. Explicit workspace ownership verification of target quotation
--   3. Row locking (FOR UPDATE) on parent quotation and version
--   4. One-time number assignment via private.assign_quotation_number() with transaction-local guard
--   5. Atomic status transition (DRAFT -> ISSUED) and quotation_number assignment in one transaction
-- (Issuance RPC is reserved for Batch 3.FT2; this foundation enforces DB-managed allocation rules).

-- ============================================================================
-- 2. SERVICES TABLE
-- ============================================================================

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id)
    on delete restrict,
  name text not null
    check (trim(name) <> ''),
  category text not null
    check (trim(category) <> ''),
  internal_description text null,
  public_title text null
    check (public_title is null or trim(public_title) <> ''),
  public_description text null,
  pricing_type text not null
    check (pricing_type in ('FIXED', 'STARTING_FROM', 'REQUEST_QUOTATION')),
  starting_price numeric(18,2) null
    check (starting_price is null or starting_price >= 0),
  estimated_duration_days integer null
    check (estimated_duration_days is null or estimated_duration_days > 0),
  default_revision_cycles integer not null default 3
    check (default_revision_cycles >= 0),
  is_public boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null
    references auth.users(id)
    on delete set null,
  updated_by uuid null
    references auth.users(id)
    on delete set null,
  archived_at timestamptz null,

  constraint services_pricing_rule_check check (
    (pricing_type in ('FIXED', 'STARTING_FROM') and starting_price is not null)
    or
    (pricing_type = 'REQUEST_QUOTATION')
  ),

  constraint services_archive_state_check check (
    archived_at is null
    or
    (is_active = false and is_public = false)
  )
);

create or replace function private.set_services_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := (select auth.uid());

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.updated_at := now();
    new.created_by := v_uid;
    new.updated_by := v_uid;
    if new.archived_at is not null then
      new.is_active := false;
      new.is_public := false;
    end if;
  elsif tg_op = 'UPDATE' then
    new.id := old.id;
    new.workspace_id := old.workspace_id;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.updated_at := now();
    new.updated_by := v_uid;

    -- Archive transition NULL -> non-NULL
    if old.archived_at is null and new.archived_at is not null then
      new.is_active := false;
      new.is_public := false;
    end if;

    -- Reactivation transition non-NULL -> NULL
    if old.archived_at is not null and new.archived_at is null then
      -- allow application to set is_active, but never automatically make public
      new.is_public := false;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.set_services_identity() from public, anon, authenticated;

create trigger trg_services_identity
  before insert or update on public.services
  for each row
  execute function private.set_services_identity();

create or replace function private.prevent_services_hard_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Hard deletion or truncate of services is strictly prohibited. Archive the service instead.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_services_hard_delete() from public, anon, authenticated;

create trigger trg_services_prevent_delete
  before delete on public.services
  for each statement
  execute function private.prevent_services_hard_delete();

create trigger trg_services_prevent_truncate
  before truncate on public.services
  for each statement
  execute function private.prevent_services_hard_delete();

-- ============================================================================
-- 3. SERVICE PACKAGES TABLE
-- ============================================================================

create table if not exists public.service_packages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id)
    on delete restrict,
  service_id uuid not null
    references public.services(id)
    on delete restrict,
  name text not null
    check (trim(name) <> ''),
  internal_description text null,
  public_description text null,
  pricing_type text not null
    check (pricing_type in ('FIXED', 'STARTING_FROM', 'REQUEST_QUOTATION')),
  price numeric(18,2) null
    check (price is null or price >= 0),
  estimated_duration_days integer null
    check (estimated_duration_days is null or estimated_duration_days > 0),
  revision_cycles integer not null default 3
    check (revision_cycles >= 0),
  is_public boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null
    references auth.users(id)
    on delete set null,
  updated_by uuid null
    references auth.users(id)
    on delete set null,
  archived_at timestamptz null,

  constraint service_packages_pricing_rule_check check (
    (pricing_type in ('FIXED', 'STARTING_FROM') and price is not null)
    or
    (pricing_type = 'REQUEST_QUOTATION')
  ),

  constraint service_packages_archive_state_check check (
    archived_at is null
    or
    (is_active = false and is_public = false)
  )
);

create or replace function private.set_service_packages_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid;
  v_svc_workspace_id uuid;
begin
  v_uid := (select auth.uid());

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.updated_at := now();
    new.created_by := v_uid;
    new.updated_by := v_uid;
    if new.archived_at is not null then
      new.is_active := false;
      new.is_public := false;
    end if;
  elsif tg_op = 'UPDATE' then
    new.id := old.id;
    new.workspace_id := old.workspace_id;
    new.service_id := old.service_id; -- immutable service_id
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.updated_at := now();
    new.updated_by := v_uid;

    if old.archived_at is null and new.archived_at is not null then
      new.is_active := false;
      new.is_public := false;
    end if;

    if old.archived_at is not null and new.archived_at is null then
      new.is_public := false;
    end if;
  end if;

  -- Cross-workspace integrity verification using FINAL normalized workspace_id & service_id
  select workspace_id into v_svc_workspace_id
  from public.services
  where id = new.service_id;

  if v_svc_workspace_id is null or v_svc_workspace_id <> new.workspace_id then
    raise exception 'Cross-workspace integrity violation: service_package workspace must match parent service workspace.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.set_service_packages_identity() from public, anon, authenticated;

create trigger trg_service_packages_identity
  before insert or update on public.service_packages
  for each row
  execute function private.set_service_packages_identity();

create or replace function private.prevent_service_packages_hard_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Hard deletion or truncate of service packages is strictly prohibited. Archive the package instead.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_service_packages_hard_delete() from public, anon, authenticated;

create trigger trg_service_packages_prevent_delete
  before delete on public.service_packages
  for each statement
  execute function private.prevent_service_packages_hard_delete();

create trigger trg_service_packages_prevent_truncate
  before truncate on public.service_packages
  for each statement
  execute function private.prevent_service_packages_hard_delete();

-- ============================================================================
-- 4. SERVICE PACKAGE FEATURES TABLE
-- ============================================================================

create table if not exists public.service_package_features (
  id uuid primary key default gen_random_uuid(),
  service_package_id uuid not null
    references public.service_packages(id)
    on delete cascade,
  feature text not null
    check (trim(feature) <> ''),
  sort_order integer not null default 0
    check (sort_order >= 0),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 5. HARDEN INBOUND SERVICE RELATIONS & INTEGRITY
-- ============================================================================

alter table public.inbound_requests
  add constraint inbound_requests_service_id_fkey
  foreign key (service_id)
  references public.services(id)
  on delete set null;

alter table public.inbound_requests
  add constraint inbound_requests_service_package_id_fkey
  foreign key (service_package_id)
  references public.service_packages(id)
  on delete set null;

create index if not exists idx_inbound_requests_service_id
  on public.inbound_requests (service_id)
  where service_id is not null;

create index if not exists idx_inbound_requests_service_package_id
  on public.inbound_requests (service_package_id)
  where service_package_id is not null;

create or replace function private.set_inbound_request_lifecycle()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current_user uuid;
  v_svc_workspace_id uuid;
  v_pkg_workspace_id uuid;
  v_pkg_service_id uuid;
  v_lead_workspace_id uuid;
begin
  if tg_op = 'INSERT' then
    new.status := 'NEW';
    new.reviewed_at := null;
    new.reviewed_by := null;
    new.converted_client_id := null;
    new.converted_lead_id := null;
    new.created_at := now();
    new.updated_at := now();

  elsif tg_op = 'UPDATE' then
    -- FIRST normalize immutable row identity, workspace scoping, and creation timestamp
    new.id := old.id;
    new.workspace_id := old.workspace_id;
    new.created_at := old.created_at;
    new.updated_at := now();

    if old.status <> 'NEW' and new.status = 'NEW' then
      raise exception 'Transition back to initial status NEW is strictly prohibited.'
        using errcode = 'P0001';
    end if;

    if old.status = 'NEW' and new.status = 'NEW' then
      new.reviewed_at := null;
      new.reviewed_by := null;
      new.converted_client_id := null;
      new.converted_lead_id := null;
    elsif old.status = 'NEW' and new.status <> 'NEW' then
      v_current_user := (select auth.uid());
      if v_current_user is null then
        raise exception 'Reviewing an inbound request requires an authenticated user identity.'
          using errcode = 'P0001';
      end if;

      new.reviewed_at := now();
      new.reviewed_by := v_current_user;
    else
      new.reviewed_at := old.reviewed_at;
      new.reviewed_by := old.reviewed_by;
    end if;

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

    -- Converted Lead workspace integrity verification
    if new.converted_lead_id is not null then
      select l.workspace_id into v_lead_workspace_id
      from public.leads l
      where l.id = new.converted_lead_id;

      if v_lead_workspace_id is null or v_lead_workspace_id <> new.workspace_id then
        raise exception 'Cross-workspace integrity violation: converted lead does not belong to the target workspace.'
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- Validate service relation integrity using FINAL normalized new.workspace_id
  if new.service_id is not null then
    select workspace_id into v_svc_workspace_id
    from public.services
    where id = new.service_id;

    if v_svc_workspace_id is null or v_svc_workspace_id <> new.workspace_id then
      raise exception 'Cross-workspace integrity violation: inbound service does not belong to the target workspace.'
        using errcode = 'P0001';
    end if;
  end if;

  if new.service_package_id is not null then
    select workspace_id, service_id into v_pkg_workspace_id, v_pkg_service_id
    from public.service_packages
    where id = new.service_package_id;

    if v_pkg_workspace_id is null or v_pkg_workspace_id <> new.workspace_id then
      raise exception 'Cross-workspace integrity violation: inbound service package does not belong to the target workspace.'
        using errcode = 'P0001';
    end if;

    if new.service_id is not null and v_pkg_service_id <> new.service_id then
      raise exception 'Cross-catalog integrity violation: inbound package does not belong to the referenced service.'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.set_inbound_request_lifecycle() from public, anon, authenticated;

-- ============================================================================
-- 6. QUOTATIONS PARENT TABLE
-- ============================================================================

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id)
    on delete restrict,
  client_id uuid null
    references public.clients(id)
    on delete restrict,
  lead_id uuid null
    references public.leads(id)
    on delete restrict,
  quotation_number text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null
    references auth.users(id)
    on delete set null,
  updated_by uuid null
    references auth.users(id)
    on delete set null,

  constraint quotations_client_or_lead_required check (
    client_id is not null or lead_id is not null
  )
);

create unique index if not exists idx_quotations_workspace_quotation_number
  on public.quotations (workspace_id, quotation_number)
  where quotation_number is not null;

create or replace function private.set_quotations_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid;
  v_client_workspace_id uuid;
  v_client_status text;
  v_lead_workspace_id uuid;
  v_lead_client_id uuid;
  v_lead_client_status text;
begin
  v_uid := (select auth.uid());

  if tg_op = 'INSERT' then
    -- Official quotation numbers MUST be DB-managed: force null on insert
    new.quotation_number := null;
    new.created_at := now();
    new.updated_at := now();
    new.created_by := v_uid;
    new.updated_by := v_uid;

  elsif tg_op = 'UPDATE' then
    -- FIRST normalize immutable row identity, workspace scoping, and creation metadata
    new.id := old.id;
    new.workspace_id := old.workspace_id;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.updated_at := now();
    new.updated_by := v_uid;

    -- Freeze official quotation identity: once quotation_number is assigned, client_id and lead_id are immutable!
    if old.quotation_number is not null then
      if (new.client_id is distinct from old.client_id) or (new.lead_id is distinct from old.lead_id) then
        raise exception 'Official quotation client and lead identity are immutable once quotation number is assigned.'
          using errcode = 'P0001';
      end if;

      if new.quotation_number is distinct from old.quotation_number then
        raise exception 'Official quotation number is immutable once assigned.'
          using errcode = 'P0001';
      end if;
    else
      -- If old.quotation_number was NULL and new.quotation_number is non-NULL:
      -- MUST only happen via private.assign_quotation_number() with transaction-local guard!
      if new.quotation_number is not null then
        if current_setting('app.assigning_quotation_number', true) is distinct from 'true' then
          raise exception 'Manual quotation number assignment is strictly prohibited. Numbers must be allocated by the system.'
            using errcode = 'P0001';
        end if;
      end if;
    end if;
  end if;

  -- Validate client and lead relationships using FINAL normalized new.workspace_id
  if new.client_id is not null then
    select workspace_id, status into v_client_workspace_id, v_client_status
    from public.clients
    where id = new.client_id;

    if v_client_workspace_id is null or v_client_workspace_id <> new.workspace_id then
      raise exception 'Cross-workspace integrity violation: client does not belong to quotation workspace.'
        using errcode = 'P0001';
    end if;

    -- On INSERT or when client_id linkage changes on UPDATE: Client must be ACTIVE
    if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.client_id is distinct from old.client_id) then
      if v_client_status is distinct from 'ACTIVE' then
        raise exception 'Cannot link quotation to archived client.'
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  if new.lead_id is not null then
    select workspace_id, client_id into v_lead_workspace_id, v_lead_client_id
    from public.leads
    where id = new.lead_id;

    if v_lead_workspace_id is null or v_lead_workspace_id <> new.workspace_id then
      raise exception 'Cross-workspace integrity violation: lead does not belong to quotation workspace.'
        using errcode = 'P0001';
    end if;

    if new.client_id is not null and v_lead_client_id is not null and v_lead_client_id <> new.client_id then
      raise exception 'Cross-client integrity violation: referenced lead belongs to a different client.'
        using errcode = 'P0001';
    end if;

    -- On INSERT or when lead_id linkage changes on UPDATE: if lead has client_id, that client must be ACTIVE
    if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.lead_id is distinct from old.lead_id) then
      if v_lead_client_id is not null then
        select status into v_lead_client_status
        from public.clients
        where id = v_lead_client_id;

        if v_lead_client_status is distinct from 'ACTIVE' then
          raise exception 'Cannot link quotation to lead associated with an archived client.'
            using errcode = 'P0001';
        end if;
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.set_quotations_identity() from public, anon, authenticated;

create trigger trg_quotations_identity
  before insert or update on public.quotations
  for each row
  execute function private.set_quotations_identity();

create or replace function private.prevent_quotations_hard_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Hard deletion or truncate of quotations is strictly prohibited.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_quotations_hard_delete() from public, anon, authenticated;

create trigger trg_quotations_prevent_delete
  before delete on public.quotations
  for each statement
  execute function private.prevent_quotations_hard_delete();

create trigger trg_quotations_prevent_truncate
  before truncate on public.quotations
  for each statement
  execute function private.prevent_quotations_hard_delete();

-- Quotation number allocator internal function with transaction-local guard
create or replace function private.assign_quotation_number(p_quotation_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_current_number text;
  v_new_number text;
begin
  select workspace_id, quotation_number
    into v_workspace_id, v_current_number
  from public.quotations
  where id = p_quotation_id
  for update;

  if not found then
    raise exception 'Quotation % not found', p_quotation_id
      using errcode = 'P0001';
  end if;

  if v_current_number is not null then
    return v_current_number;
  end if;

  v_new_number := private.allocate_document_number(v_workspace_id, 'QUOTATION');

  -- Set transaction-local guard to permit quotation_number assignment
  perform set_config('app.assigning_quotation_number', 'true', true);

  update public.quotations
  set quotation_number = v_new_number,
      updated_at = now()
  where id = p_quotation_id;

  perform set_config('app.assigning_quotation_number', 'false', true);

  return v_new_number;
end;
$$;

revoke all on function private.assign_quotation_number(uuid) from public, anon, authenticated;

-- NOTE [FT2 Issuance Architecture Contract]:
-- private.assign_quotation_number() is accessible ONLY by internal triggers and future trusted issuance RPC.
-- Official issuance requires a dedicated SECURITY DEFINER RPC in FT2 that performs:
--   1. Authenticated session check & caller active OWNER validation in caller workspace
--   2. Quotation and version workspace ownership validation
--   3. Row lock (FOR UPDATE) on quotations and quotation_versions
--   4. One-time assignment of official quotation_number via private.assign_quotation_number()
--   5. Status advancement to ISSUED
-- Direct client assignment of quotation_number remains blocked by trg_quotations_identity.

-- ============================================================================
-- 7. QUOTATION VERSIONS TABLE
-- ============================================================================

create table if not exists public.quotation_versions (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null
    references public.quotations(id)
    on delete restrict,
  version_number integer not null
    check (version_number > 0),
  status text not null default 'DRAFT'
    check (
      status in (
        'DRAFT',
        'ISSUED',
        'SENT',
        'NEGOTIATION',
        'ACCEPTED',
        'REJECTED',
        'EXPIRED',
        'CANCELLED',
        'SUPERSEDED'
      )
    ),
  scope text null,
  timeline text null,
  payment_terms text null,
  revision_terms text null,
  valid_until date null,
  subtotal numeric(18,2) not null default 0
    check (subtotal >= 0),
  discount numeric(18,2) not null default 0
    check (discount >= 0),
  tax numeric(18,2) not null default 0
    check (tax >= 0),
  total numeric(18,2) not null default 0
    check (total >= 0),
  created_at timestamptz not null default now(),
  created_by uuid null
    references auth.users(id)
    on delete set null,

  constraint quotation_versions_unique unique (quotation_id, version_number),
  constraint quotation_versions_discount_limit_check check (discount <= subtotal)
);

create or replace function private.set_quotation_versions_lifecycle()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid;
  v_calc_subtotal numeric(18,2);
  v_parent_quotation_number text;
begin
  v_uid := (select auth.uid());

  if tg_op = 'INSERT' then
    -- FORCE initial status to DRAFT
    new.status := 'DRAFT';
    new.created_at := now();
    new.created_by := v_uid;

    -- Subtotal MUST be DB-derived: on DRAFT INSERT, start at 0 (items do not exist yet)
    new.subtotal := 0;

    -- Enforce discount <= subtotal (0) on initial draft creation
    if coalesce(new.discount, 0) > 0 then
      raise exception 'Quotation version subtotal starts at 0; discount (%) cannot exceed subtotal (0) on initial draft creation.',
        new.discount
        using errcode = 'P0001';
    end if;

    new.discount := 0;
    new.tax := coalesce(new.tax, 0);
    new.total := new.subtotal - new.discount + new.tax;

  elsif tg_op = 'UPDATE' then
    new.id := old.id;
    new.quotation_id := old.quotation_id;
    new.version_number := old.version_number;
    new.created_at := old.created_at;
    new.created_by := old.created_by;

    -- Block non-DRAFT -> DRAFT bypass invariant!
    if old.status <> 'DRAFT' and new.status = 'DRAFT' then
      raise exception 'Quotation version % cannot transition from % back to DRAFT.',
        old.version_number, old.status
        using errcode = 'P0001';
    end if;

    -- Official status invariant: transition from DRAFT to any non-DRAFT status
    -- must never succeed if the parent quotation_number is NULL.
    if old.status = 'DRAFT' and new.status is distinct from 'DRAFT' then
      select q.quotation_number into v_parent_quotation_number
      from public.quotations q
      where q.id = new.quotation_id;

      if v_parent_quotation_number is null then
        raise exception 'Cannot transition quotation version % to % without an official quotation number on parent quotation.',
          new.version_number, new.status
          using errcode = 'P0001';
      end if;
    end if;

    -- Commercial content immutability: once version leaves DRAFT, commercial content cannot be altered!
    if old.status <> 'DRAFT' then
      if (
        new.scope is distinct from old.scope or
        new.timeline is distinct from old.timeline or
        new.payment_terms is distinct from old.payment_terms or
        new.revision_terms is distinct from old.revision_terms or
        new.valid_until is distinct from old.valid_until or
        new.subtotal is distinct from old.subtotal or
        new.discount is distinct from old.discount or
        new.tax is distinct from old.tax or
        new.total is distinct from old.total
      ) then
        raise exception 'Commercial content of quotation version % is immutable because status is % (not DRAFT). Create a new version instead.',
          old.version_number, old.status
          using errcode = 'P0001';
      end if;
    else
      -- Still DRAFT: NEVER trust client-supplied subtotal!
      -- Recalculate subtotal from actual quotation_items of FINAL normalized quotation version ID
      select coalesce(sum(total), 0) into v_calc_subtotal
      from public.quotation_items
      where quotation_version_id = new.id;

      new.subtotal := v_calc_subtotal;
      new.discount := coalesce(new.discount, 0);
      new.tax := coalesce(new.tax, 0);

      -- Enforce discount <= subtotal invariant
      if new.discount > new.subtotal then
        raise exception 'Quotation version discount (%) cannot exceed subtotal (%).',
          new.discount, new.subtotal
          using errcode = 'P0001';
      end if;

      -- Total must always equal subtotal - discount + tax
      new.total := (new.subtotal - new.discount) + new.tax;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.set_quotation_versions_lifecycle() from public, anon, authenticated;

create trigger trg_quotation_versions_lifecycle
  before insert or update on public.quotation_versions
  for each row
  execute function private.set_quotation_versions_lifecycle();

create or replace function private.prevent_quotation_versions_hard_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Hard deletion or truncate of quotation versions is strictly prohibited.'
    using errcode = 'P0001';
end;
$$;

revoke all on function private.prevent_quotation_versions_hard_delete() from public, anon, authenticated;

create trigger trg_quotation_versions_prevent_delete
  before delete on public.quotation_versions
  for each statement
  execute function private.prevent_quotation_versions_hard_delete();

create trigger trg_quotation_versions_prevent_truncate
  before truncate on public.quotation_versions
  for each statement
  execute function private.prevent_quotation_versions_hard_delete();

-- ============================================================================
-- 8. QUOTATION ITEMS TABLE & TRUSTED RECALCULATION
-- ============================================================================

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_version_id uuid not null
    references public.quotation_versions(id)
    on delete cascade,
  service_id uuid null
    references public.services(id)
    on delete restrict,
  service_package_id uuid null
    references public.service_packages(id)
    on delete restrict,
  description text not null
    check (trim(description) <> ''),
  quantity numeric(12,2) not null default 1
    check (quantity > 0),
  unit text not null default 'item'
    check (trim(unit) <> ''),
  unit_price numeric(18,2) not null
    check (unit_price >= 0),
  discount numeric(18,2) not null default 0
    check (discount >= 0),
  total numeric(18,2) not null
    check (total >= 0),
  sort_order integer not null default 0
    check (sort_order >= 0),
  created_at timestamptz not null default now(),

  constraint quotation_items_discount_limit check (discount <= (quantity * unit_price))
);

-- Trigger to recalculate version subtotal & total when items are mutated
create or replace function private.sync_quotation_version_subtotal(p_version_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subtotal numeric(18,2);
  v_discount numeric(18,2);
  v_tax numeric(18,2);
  v_status text;
begin
  -- Lock parent quotation_versions row FOR UPDATE to safely serialize recalculation
  select status, discount, tax
    into v_status, v_discount, v_tax
  from public.quotation_versions
  where id = p_version_id
  for update;

  if not found then
    return;
  end if;

  if v_status <> 'DRAFT' then
    raise exception 'Quotation items cannot be mutated when version status is % (must be DRAFT)', v_status
      using errcode = 'P0001';
  end if;

  select coalesce(sum(total), 0) into v_subtotal
  from public.quotation_items
  where quotation_version_id = p_version_id;

  if v_discount > v_subtotal then
    raise exception 'Quotation version discount (%) cannot exceed subtotal (%).', v_discount, v_subtotal
      using errcode = 'P0001';
  end if;

  update public.quotation_versions
  set subtotal = v_subtotal,
      total = (v_subtotal - v_discount) + v_tax
  where id = p_version_id;
end;
$$;

revoke all on function private.sync_quotation_version_subtotal(uuid) from public, anon, authenticated;

create or replace function private.handle_quotation_item_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_version_id uuid;
  v_version_status text;
  v_quotation_workspace_id uuid;
  v_svc_workspace_id uuid;
  v_pkg_workspace_id uuid;
  v_pkg_service_id uuid;
begin
  -- Safe explicit TG_OP handling
  if tg_op = 'DELETE' then
    v_version_id := old.quotation_version_id;
  elsif tg_op = 'UPDATE' then
    -- Normalize immutable identity and parent version linkage
    new.id := old.id;
    new.quotation_version_id := old.quotation_version_id;
    new.created_at := old.created_at;
    v_version_id := new.quotation_version_id;
  else
    v_version_id := new.quotation_version_id;
  end if;

  -- 1. Check parent version status and lock parent quotation_versions row FOR UPDATE
  -- to serialize concurrent item mutations on the same quotation version and prevent subtotal drift
  select v.status, q.workspace_id
    into v_version_status, v_quotation_workspace_id
  from public.quotation_versions v
  join public.quotations q on q.id = v.quotation_id
  where v.id = v_version_id
  for update of v;

  if v_version_status is null then
    raise exception 'Parent quotation version not found for item.'
      using errcode = 'P0001';
  end if;

  if v_version_status <> 'DRAFT' then
    raise exception 'Quotation items cannot be modified, inserted, or deleted because version status is % (not DRAFT).', v_version_status
      using errcode = 'P0001';
  end if;

  -- 2. Verify catalog linkage and cross-workspace integrity on insert or update
  if tg_op in ('INSERT', 'UPDATE') then
    if new.service_id is not null then
      select workspace_id into v_svc_workspace_id
      from public.services
      where id = new.service_id;

      if v_svc_workspace_id is null or v_svc_workspace_id <> v_quotation_workspace_id then
        raise exception 'Cross-workspace integrity violation: service does not belong to quotation workspace.'
          using errcode = 'P0001';
      end if;
    end if;

    if new.service_package_id is not null then
      select workspace_id, service_id into v_pkg_workspace_id, v_pkg_service_id
      from public.service_packages
      where id = new.service_package_id;

      if v_pkg_workspace_id is null or v_pkg_workspace_id <> v_quotation_workspace_id then
        raise exception 'Cross-workspace integrity violation: package does not belong to quotation workspace.'
          using errcode = 'P0001';
      end if;

      if new.service_id is not null and v_pkg_service_id <> new.service_id then
        raise exception 'Cross-catalog integrity violation: package does not belong to the referenced service.'
          using errcode = 'P0001';
      end if;
    end if;

    -- Trusted money calculation: total = (quantity * unit_price) - discount
    new.total := (new.quantity * new.unit_price) - new.discount;
  end if;

  return coalesce(new, old);
end;
$$;

revoke all on function private.handle_quotation_item_mutation() from public, anon, authenticated;

create trigger trg_quotation_items_before
  before insert or update or delete on public.quotation_items
  for each row
  execute function private.handle_quotation_item_mutation();

create or replace function private.handle_quotation_item_after_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_version_id uuid;
  v_caller uuid;
  v_caller_role text;
  v_caller_status text;
  v_caller_workspace uuid;
  v_version_workspace uuid;
begin
  if tg_op = 'INSERT' or tg_op = 'UPDATE' then
    v_version_id := new.quotation_version_id;
  elsif tg_op = 'DELETE' then
    v_version_id := old.quotation_version_id;
  end if;

  -- 1. Explicit authentication check: auth.uid() MUST be present (no anonymous path)
  v_caller := (select auth.uid());
  if v_caller is null then
    raise exception 'Authentication required.'
      using errcode = 'P0001';
  end if;

  -- 2. User profile check: profile must exist
  select role, status, workspace_id
    into v_caller_role, v_caller_status, v_caller_workspace
  from public.user_profiles
  where auth_user_id = v_caller;

  if not found then
    raise exception 'User profile not found.'
      using errcode = 'P0001';
  end if;

  -- 3. Null-safe fail-closed OWNER authorization check
  if v_caller_role is distinct from 'OWNER'
     or v_caller_status is distinct from 'ACTIVE'
     or v_caller_workspace is null
  then
    raise exception 'Unauthorized: active OWNER required.'
      using errcode = 'P0001';
  end if;

  -- 4. Cross-workspace check: quotation version workspace must match active OWNER workspace
  select q.workspace_id into v_version_workspace
  from public.quotation_versions v
  join public.quotations q on q.id = v.quotation_id
  where v.id = v_version_id;

  if v_version_workspace is null or v_version_workspace is distinct from v_caller_workspace then
    raise exception 'Cross-workspace integrity violation: quotation version does not belong to caller workspace.'
      using errcode = 'P0001';
  end if;

  perform private.sync_quotation_version_subtotal(v_version_id);
  return null;
end;
$$;

revoke all on function private.handle_quotation_item_after_sync() from public, anon, authenticated;

create trigger trg_quotation_items_after_sync
  after insert or update or delete on public.quotation_items
  for each row
  execute function private.handle_quotation_item_after_sync();

-- ============================================================================
-- 9. ATOMIC QUOTATION CREATION & CLONING RPCs
-- ============================================================================

-- Atomic creation of Quotation parent + initial V1 draft in one transaction
create or replace function public.create_quotation_draft(
  p_client_id uuid default null,
  p_lead_id uuid default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_caller uuid;
  v_caller_role text;
  v_caller_status text;
  v_caller_workspace uuid;
  v_client_workspace_id uuid;
  v_client_status text;
  v_lead_workspace_id uuid;
  v_lead_client_id uuid;
  v_lead_client_status text;
  v_new_quotation record;
  v_initial_version record;
begin
  -- 1. Authorization: explicit authentication & null-safe fail-closed active OWNER check
  v_caller := (select auth.uid());
  if v_caller is null then
    raise exception 'Authentication required.'
      using errcode = 'P0001';
  end if;

  select role, status, workspace_id
    into v_caller_role, v_caller_status, v_caller_workspace
  from public.user_profiles
  where auth_user_id = v_caller;

  if not found then
    raise exception 'User profile not found.'
      using errcode = 'P0001';
  end if;

  if v_caller_role is distinct from 'OWNER'
     or v_caller_status is distinct from 'ACTIVE'
     or v_caller_workspace is null
  then
    raise exception 'Unauthorized: active OWNER required.'
      using errcode = 'P0001';
  end if;

  -- 2. Input validation
  if p_client_id is null and p_lead_id is null then
    raise exception 'Quotation must be linked to at least a client or a lead.'
      using errcode = 'P0001';
  end if;

  if p_client_id is not null then
    select workspace_id, status into v_client_workspace_id, v_client_status
    from public.clients
    where id = p_client_id;

    if v_client_workspace_id is null or v_client_workspace_id is distinct from v_caller_workspace then
      raise exception 'Cross-workspace integrity violation: client does not belong to caller workspace.'
        using errcode = 'P0001';
    end if;

    if v_client_status is distinct from 'ACTIVE' then
      raise exception 'Cannot create quotation for archived client.'
        using errcode = 'P0001';
    end if;
  end if;

  if p_lead_id is not null then
    select workspace_id, client_id into v_lead_workspace_id, v_lead_client_id
    from public.leads
    where id = p_lead_id;

    if v_lead_workspace_id is null or v_lead_workspace_id is distinct from v_caller_workspace then
      raise exception 'Cross-workspace integrity violation: lead does not belong to caller workspace.'
        using errcode = 'P0001';
    end if;

    if p_client_id is not null and v_lead_client_id is not null and v_lead_client_id is distinct from p_client_id then
      raise exception 'Cross-client integrity violation: referenced lead belongs to a different client.'
        using errcode = 'P0001';
    end if;

    if v_lead_client_id is not null then
      select status into v_lead_client_status
      from public.clients
      where id = v_lead_client_id;

      if v_lead_client_status is distinct from 'ACTIVE' then
        raise exception 'Cannot create quotation for lead linked to archived client.'
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- 3. Atomic insert parent
  insert into public.quotations (
    workspace_id,
    client_id,
    lead_id
  ) values (
    v_caller_workspace,
    p_client_id,
    p_lead_id
  ) returning * into v_new_quotation;

  -- 4. Atomic insert initial V1 draft
  insert into public.quotation_versions (
    quotation_id,
    version_number,
    status,
    subtotal,
    discount,
    tax,
    total,
    created_by
  ) values (
    v_new_quotation.id,
    1,
    'DRAFT',
    0,
    0,
    0,
    0,
    v_caller
  ) returning * into v_initial_version;

  return jsonb_build_object(
    'quotation', to_jsonb(v_new_quotation),
    'initialVersion', to_jsonb(v_initial_version)
  );
end;
$$;

revoke all on function public.create_quotation_draft(uuid, uuid) from public, anon;
grant execute on function public.create_quotation_draft(uuid, uuid) to authenticated;

-- Atomic creation of a new quotation version (with safe discount clone sequencing)
create or replace function public.create_quotation_version(
  p_quotation_id uuid,
  p_source_version_id uuid default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_caller uuid;
  v_caller_role text;
  v_caller_status text;
  v_caller_workspace uuid;
  v_quotation record;
  v_source_version record;
  v_next_version_num integer;
  v_new_version record;
begin
  -- 1. Authorization check: explicit authentication & null-safe fail-closed active OWNER check
  v_caller := (select auth.uid());
  if v_caller is null then
    raise exception 'Authentication required.'
      using errcode = 'P0001';
  end if;

  select role, status, workspace_id
    into v_caller_role, v_caller_status, v_caller_workspace
  from public.user_profiles
  where auth_user_id = v_caller;

  if not found then
    raise exception 'User profile not found.'
      using errcode = 'P0001';
  end if;

  if v_caller_role is distinct from 'OWNER'
     or v_caller_status is distinct from 'ACTIVE'
     or v_caller_workspace is null
  then
    raise exception 'Unauthorized: active OWNER required.'
      using errcode = 'P0001';
  end if;

  -- 2. Lock quotation parent row FOR UPDATE to safely prevent race conditions
  select * into v_quotation
  from public.quotations
  where id = p_quotation_id
  for update;

  if not found then
    raise exception 'Quotation % does not exist.', p_quotation_id
      using errcode = 'P0001';
  end if;

  if v_quotation.workspace_id is null or v_quotation.workspace_id is distinct from v_caller_workspace then
    raise exception 'Access denied: quotation belongs to a different workspace.'
      using errcode = 'P0001';
  end if;

  -- 3. Determine next version number
  select coalesce(max(version_number), 0) + 1 into v_next_version_num
  from public.quotation_versions
  where quotation_id = p_quotation_id;

  -- 4. Create new version
  if p_source_version_id is not null then
    select * into v_source_version
    from public.quotation_versions
    where id = p_source_version_id
      and quotation_id = p_quotation_id;

    if not found then
      raise exception 'Source quotation version % not found in quotation %.', p_source_version_id, p_quotation_id
        using errcode = 'P0001';
    end if;

    -- Step A: Insert new DRAFT version with starting 0 values to safely clone items without discount <= subtotal violations!
    insert into public.quotation_versions (
      quotation_id,
      version_number,
      status,
      scope,
      timeline,
      payment_terms,
      revision_terms,
      valid_until,
      subtotal,
      discount,
      tax,
      total,
      created_by
    ) values (
      p_quotation_id,
      v_next_version_num,
      'DRAFT',
      v_source_version.scope,
      v_source_version.timeline,
      v_source_version.payment_terms,
      v_source_version.revision_terms,
      v_source_version.valid_until,
      0,
      0,
      0,
      0,
      v_caller
    ) returning * into v_new_version;

    -- Step B: Clone all quotation items as commercial snapshots
    insert into public.quotation_items (
      quotation_version_id,
      service_id,
      service_package_id,
      description,
      quantity,
      unit,
      unit_price,
      discount,
      total,
      sort_order
    )
    select
      v_new_version.id,
      service_id,
      service_package_id,
      description,
      quantity,
      unit,
      unit_price,
      discount,
      total,
      sort_order
    from public.quotation_items
    where quotation_version_id = p_source_version_id
    order by sort_order asc, created_at asc;

    -- Step C: After all items are cloned and subtotal is synchronized, apply source discount and tax
    update public.quotation_versions
    set discount = v_source_version.discount,
        tax = v_source_version.tax
    where id = v_new_version.id
    returning * into v_new_version;

  else
    -- Empty DRAFT version V1 or fresh draft
    insert into public.quotation_versions (
      quotation_id,
      version_number,
      status,
      subtotal,
      discount,
      tax,
      total,
      created_by
    ) values (
      p_quotation_id,
      v_next_version_num,
      'DRAFT',
      0,
      0,
      0,
      0,
      v_caller
    ) returning * into v_new_version;
  end if;

  return to_jsonb(v_new_version);
end;
$$;

revoke all on function public.create_quotation_version(uuid, uuid) from public, anon;
grant execute on function public.create_quotation_version(uuid, uuid) to authenticated;

-- ============================================================================
-- 10. INDEXES
-- ============================================================================

-- Services
create index if not exists idx_services_workspace_active
  on public.services (workspace_id, is_active);

create index if not exists idx_services_workspace_public
  on public.services (workspace_id, is_public);

create index if not exists idx_services_workspace_category
  on public.services (workspace_id, category);

create index if not exists idx_services_created_by
  on public.services (created_by)
  where created_by is not null;

create index if not exists idx_services_updated_by
  on public.services (updated_by)
  where updated_by is not null;

-- Service Packages
create index if not exists idx_service_packages_ws_svc_active
  on public.service_packages (workspace_id, service_id, is_active);

create index if not exists idx_service_packages_workspace_public
  on public.service_packages (workspace_id, is_public);

create index if not exists idx_service_packages_created_by
  on public.service_packages (created_by)
  where created_by is not null;

create index if not exists idx_service_packages_updated_by
  on public.service_packages (updated_by)
  where updated_by is not null;

-- Package Features
create index if not exists idx_service_package_features_pkg_order
  on public.service_package_features (service_package_id, sort_order);

-- Quotations
create index if not exists idx_quotations_workspace_created_at
  on public.quotations (workspace_id, created_at desc);

create index if not exists idx_quotations_client_id
  on public.quotations (client_id)
  where client_id is not null;

create index if not exists idx_quotations_lead_id
  on public.quotations (lead_id)
  where lead_id is not null;

create index if not exists idx_quotations_created_by
  on public.quotations (created_by)
  where created_by is not null;

create index if not exists idx_quotations_updated_by
  on public.quotations (updated_by)
  where updated_by is not null;

-- Quotation Versions
create index if not exists idx_quotation_versions_quote_version_desc
  on public.quotation_versions (quotation_id, version_number desc);

create index if not exists idx_quotation_versions_quote_status
  on public.quotation_versions (quotation_id, status);

create index if not exists idx_quotation_versions_created_by
  on public.quotation_versions (created_by)
  where created_by is not null;

-- Quotation Items
create index if not exists idx_quotation_items_version_sort
  on public.quotation_items (quotation_version_id, sort_order);

create index if not exists idx_quotation_items_service_id
  on public.quotation_items (service_id)
  where service_id is not null;

create index if not exists idx_quotation_items_service_package_id
  on public.quotation_items (service_package_id)
  where service_package_id is not null;

-- ============================================================================
-- 11. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.number_sequences enable row level security;
alter table public.services enable row level security;
alter table public.service_packages enable row level security;
alter table public.service_package_features enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_versions enable row level security;
alter table public.quotation_items enable row level security;

-- number_sequences: internal read-only for active owner in their workspace
create policy number_sequences_owner_select on public.number_sequences
  for select to authenticated
  using (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

-- services: active owner select/insert/update in matching workspace
create policy services_owner_select on public.services
  for select to authenticated
  using (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

create policy services_owner_insert on public.services
  for insert to authenticated
  with check (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

create policy services_owner_update on public.services
  for update to authenticated
  using (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  )
  with check (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

-- service_packages: active owner select/insert/update in matching workspace
create policy service_packages_owner_select on public.service_packages
  for select to authenticated
  using (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

create policy service_packages_owner_insert on public.service_packages
  for insert to authenticated
  with check (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

create policy service_packages_owner_update on public.service_packages
  for update to authenticated
  using (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  )
  with check (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

-- service_package_features: resolved through service_package workspace
create policy features_owner_select on public.service_package_features
  for select to authenticated
  using (
    service_package_id in (
      select sp.id from public.service_packages sp
      where sp.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy features_owner_insert on public.service_package_features
  for insert to authenticated
  with check (
    service_package_id in (
      select sp.id from public.service_packages sp
      where sp.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy features_owner_update on public.service_package_features
  for update to authenticated
  using (
    service_package_id in (
      select sp.id from public.service_packages sp
      where sp.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  )
  with check (
    service_package_id in (
      select sp.id from public.service_packages sp
      where sp.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy features_owner_delete on public.service_package_features
  for delete to authenticated
  using (
    service_package_id in (
      select sp.id from public.service_packages sp
      where sp.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

-- quotations: active owner select/insert/update
create policy quotations_owner_select on public.quotations
  for select to authenticated
  using (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

create policy quotations_owner_insert on public.quotations
  for insert to authenticated
  with check (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

create policy quotations_owner_update on public.quotations
  for update to authenticated
  using (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  )
  with check (
    workspace_id in (
      select workspace_id from public.user_profiles
      where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
    )
  );

-- quotation_versions: resolved through parent quotation workspace
create policy versions_owner_select on public.quotation_versions
  for select to authenticated
  using (
    quotation_id in (
      select q.id from public.quotations q
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy versions_owner_insert on public.quotation_versions
  for insert to authenticated
  with check (
    quotation_id in (
      select q.id from public.quotations q
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy versions_owner_update on public.quotation_versions
  for update to authenticated
  using (
    quotation_id in (
      select q.id from public.quotations q
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  )
  with check (
    quotation_id in (
      select q.id from public.quotations q
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

-- quotation_items: resolved through parent quotation version and quotation
create policy items_owner_select on public.quotation_items
  for select to authenticated
  using (
    quotation_version_id in (
      select v.id from public.quotation_versions v
      join public.quotations q on q.id = v.quotation_id
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy items_owner_insert on public.quotation_items
  for insert to authenticated
  with check (
    quotation_version_id in (
      select v.id from public.quotation_versions v
      join public.quotations q on q.id = v.quotation_id
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy items_owner_update on public.quotation_items
  for update to authenticated
  using (
    quotation_version_id in (
      select v.id from public.quotation_versions v
      join public.quotations q on q.id = v.quotation_id
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  )
  with check (
    quotation_version_id in (
      select v.id from public.quotation_versions v
      join public.quotations q on q.id = v.quotation_id
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

create policy items_owner_delete on public.quotation_items
  for delete to authenticated
  using (
    quotation_version_id in (
      select v.id from public.quotation_versions v
      join public.quotations q on q.id = v.quotation_id
      where q.workspace_id in (
        select workspace_id from public.user_profiles
        where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'
      )
    )
  );

-- ============================================================================
-- 12. LEAST-PRIVILEGE TABLE GRANTS (REVOKE BROAD PRIVILEGES)
-- ============================================================================

-- Revoke all default table privileges from public, anon, and authenticated
revoke all on public.number_sequences from public, anon, authenticated;
revoke all on public.services from public, anon, authenticated;
revoke all on public.service_packages from public, anon, authenticated;
revoke all on public.service_package_features from public, anon, authenticated;
revoke all on public.quotations from public, anon, authenticated;
revoke all on public.quotation_versions from public, anon, authenticated;
revoke all on public.quotation_items from public, anon, authenticated;

-- Grant only precise operational privileges to authenticated (NO truncate, references, trigger)
grant select on public.number_sequences to authenticated;
grant select, insert, update on public.services to authenticated;
grant select, insert, update on public.service_packages to authenticated;
grant select, insert, update, delete on public.service_package_features to authenticated;
grant select, insert on public.quotations to authenticated;
grant update (client_id, lead_id) on public.quotations to authenticated;

grant select, insert on public.quotation_versions to authenticated;
grant update (
  scope,
  timeline,
  payment_terms,
  revision_terms,
  valid_until,
  discount,
  tax
) on public.quotation_versions to authenticated;
grant select, insert, update, delete on public.quotation_items to authenticated;
