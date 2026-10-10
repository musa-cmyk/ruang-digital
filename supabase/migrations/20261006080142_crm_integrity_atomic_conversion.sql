-- RUANG DIGITAL — MIGRATION: 20261005093000_crm_integrity_atomic_conversion.sql
-- Description: CRM Integrity Hardening and Atomic Inbound-to-Lead PostgreSQL RPC
-- Requirements: BATCH 2.FT3
--   1. Add real Foreign Key and index for public.client_communications.lead_id -> public.leads(id)
--   2. Enforce cross-workspace and cross-client communication-to-lead integrity in trigger
--   3. Enforce lead initial status NEW, lost_reason NULL, archived_at NULL in private.set_leads_identity()
--   4. Implement atomic public.convert_inbound_to_lead RPC (SECURITY INVOKER)

-- ============================================================================
-- 1. Foreign Key & Index: public.client_communications.lead_id
-- ============================================================================

alter table public.client_communications
  add constraint client_communications_lead_id_fkey
  foreign key (lead_id)
  references public.leads(id)
  on delete set null;

create index if not exists idx_client_communications_lead_id
  on public.client_communications (lead_id)
  where lead_id is not null;

-- ============================================================================
-- 2. Communication -> Lead Integrity Trigger Update
-- ============================================================================

create or replace function private.set_client_communications_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_client_workspace_id uuid;
  v_lead_workspace_id uuid;
  v_lead_client_id uuid;
begin
  -- 1. Identity & Immutable Normalization
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
    new.communication_at := coalesce(new.communication_at, now());
  elsif tg_op = 'UPDATE' then
    new.id := old.id;
    new.client_id := old.client_id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    -- Editable fields: project_id, lead_id, channel, type, summary, follow_up_date, communication_at
  end if;

  -- 2. Validate communication -> lead integrity using normalized new.client_id & new.lead_id
  if new.lead_id is not null then
    -- 1. Ensure parent client exists and fetch workspace_id
    select c.workspace_id into v_client_workspace_id
    from public.clients c
    where c.id = new.client_id;

    if v_client_workspace_id is null then
      raise exception 'Parent client does not exist for communication record.'
        using errcode = 'P0001';
    end if;

    -- 2. Ensure referenced lead exists and fetch workspace_id and client_id
    select l.workspace_id, l.client_id into v_lead_workspace_id, v_lead_client_id
    from public.leads l
    where l.id = new.lead_id;

    if v_lead_workspace_id is null then
      raise exception 'Referenced lead does not exist.'
        using errcode = 'P0001';
    end if;

    -- 3. Ensure lead belongs to the exact same workspace as the client
    if v_lead_workspace_id <> v_client_workspace_id then
      raise exception 'Cross-workspace integrity violation: communication client and referenced lead must belong to the same workspace.'
        using errcode = 'P0001';
    end if;

    -- 4. If lead has client_id set, it MUST match the communication client_id
    if v_lead_client_id is not null and v_lead_client_id <> new.client_id then
      raise exception 'Cross-client integrity violation: referenced lead belongs to a different client.'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.set_client_communications_identity() from public, anon, authenticated;

-- ============================================================================
-- 3. Lead Initial State Hardening in private.set_leads_identity()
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
    -- Force canonical initial state on creation
    new.status := 'NEW';
    new.lost_reason := null;
    new.archived_at := null;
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

-- ============================================================================
-- 4. Atomic Inbound-to-Lead PostgreSQL RPC
-- ============================================================================

create or replace function public.convert_inbound_to_lead(
  p_inbound_request_id uuid,
  p_title text,
  p_client_id uuid default null,
  p_estimated_value numeric default null,
  p_follow_up_date date default null,
  p_notes text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_workspace_id uuid;
  v_inbound public.inbound_requests%rowtype;
  v_new_lead public.leads%rowtype;
  v_updated_inbound public.inbound_requests%rowtype;
begin
  -- 1. Authorization: verify active session
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Unauthenticated session: authentication required.'
      using errcode = 'P0001';
  end if;

  -- 2. Authorization: verify caller is an ACTIVE OWNER and resolve workspace
  select up.workspace_id into v_workspace_id
  from public.user_profiles up
  where up.auth_user_id = v_user_id
    and up.role = 'OWNER'
    and up.status = 'ACTIVE';

  if v_workspace_id is null then
    raise exception 'Unauthorized: caller must be an active OWNER of the workspace.'
      using errcode = 'P0001';
  end if;

  -- 3. Lock inbound request row for update to prevent concurrent conversions
  select * into v_inbound
  from public.inbound_requests ir
  where ir.id = p_inbound_request_id
    and ir.workspace_id = v_workspace_id
  for update;

  if v_inbound.id is null then
    raise exception 'Inbound request not found in caller workspace.'
      using errcode = 'P0001';
  end if;

  -- 4. Verify convertible state (only NEW and REVIEWED are eligible)
  if v_inbound.status not in ('NEW', 'REVIEWED') then
    raise exception 'Inbound request is in state % and cannot be converted.', v_inbound.status
      using errcode = 'P0001';
  end if;

  -- 5. Title validation
  if p_title is null or trim(p_title) = '' then
    raise exception 'Title is required and cannot be blank.'
      using errcode = 'P0001';
  end if;

  -- 6. Optional Client Validation: must exist within the caller workspace
  if p_client_id is not null then
    if not exists (
      select 1
      from public.clients c
      where c.id = p_client_id
        and c.workspace_id = v_workspace_id
    ) then
      raise exception 'Cross-workspace integrity violation: specified client does not belong to the target workspace.'
        using errcode = 'P0001';
    end if;
  end if;

  -- 7. Insert new Lead record
  insert into public.leads (
    workspace_id,
    inbound_request_id,
    client_id,
    title,
    contact_name,
    contact_email,
    contact_phone,
    company_name,
    source,
    status,
    estimated_value,
    follow_up_date,
    notes
  )
  values (
    v_workspace_id,
    v_inbound.id,
    p_client_id,
    trim(p_title),
    v_inbound.sender_name,
    v_inbound.sender_email,
    v_inbound.sender_phone,
    v_inbound.company_name,
    v_inbound.source,
    'NEW',
    p_estimated_value,
    p_follow_up_date,
    p_notes
  )
  returning * into v_new_lead;

  -- 8. Update Inbound Request record to CONVERTED
  update public.inbound_requests
  set
    status = 'CONVERTED',
    converted_lead_id = v_new_lead.id,
    converted_client_id = coalesce(p_client_id, converted_client_id)
  where id = v_inbound.id
  returning * into v_updated_inbound;

  -- 9. Return atomically captured records as JSONB
  return jsonb_build_object(
    'lead', to_jsonb(v_new_lead),
    'inbound', to_jsonb(v_updated_inbound)
  );
end;
$$;

revoke all on function public.convert_inbound_to_lead(uuid, text, uuid, numeric, date, text) from public, anon;
grant execute on function public.convert_inbound_to_lead(uuid, text, uuid, numeric, date, text) to authenticated;
