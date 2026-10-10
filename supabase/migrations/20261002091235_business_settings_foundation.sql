-- RUANG DIGITAL — MIGRATION: 20261002011000_business_settings_foundation.sql
-- Description: Business Settings and Audit Foundation schema (Revision 2 — Grant & TRUNCATE Hardened)
-- Tables: business_profiles, bank_accounts, app_settings, audit_logs
-- Hardened: workspaces, user_profiles grants normalized; audit_logs TRUNCATE statement guard added
-- Requirements: MASTER_PRD.md §11 (Settings), §36 (Audit), §50 (PDF generation)
--               Database_Schema.md §1.2-1.9, §2 (Foundation Map), BR-AUD-001, BR-PAY-004

-- ============================================================================
-- 1. Helper Trigger Function: Updated Timestamp Management
--    Uses SECURITY INVOKER with fixed search_path = ''
-- ============================================================================
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;

-- ============================================================================
-- 2. Audit Logs Foundation Table (Immutable Append-Only Audit Trail)
-- ============================================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete restrict,
  action text not null check (trim(action) <> ''),
  entity_type text not null check (trim(entity_type) <> ''),
  entity_id uuid null,
  before_state jsonb null,
  after_state jsonb null,
  reason text null,
  created_at timestamptz not null default now()
);

-- Audit log indexes for workspace query, entity drill-down, and chronological inspection
create index if not exists idx_audit_logs_workspace_id
  on public.audit_logs (workspace_id);

create index if not exists idx_audit_logs_entity
  on public.audit_logs (workspace_id, entity_type, entity_id);

create index if not exists idx_audit_logs_created_at
  on public.audit_logs (workspace_id, created_at desc);

-- Database-level immutability guard: prevents any UPDATE, DELETE, or TRUNCATE on audit_logs
create or replace function private.prevent_audit_logs_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Audit logs are immutable and append-only. UPDATE, DELETE, and TRUNCATE operations are prohibited (BR-AUD-001).';
end;
$$;

revoke all on function private.prevent_audit_logs_mutation() from public, anon, authenticated;

-- Row-level guard against UPDATE or DELETE
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row
  execute function private.prevent_audit_logs_mutation();

-- Statement-level guard against TRUNCATE
create trigger trg_audit_logs_truncate_guard
  before truncate on public.audit_logs
  for each statement
  execute function private.prevent_audit_logs_mutation();

-- Enable RLS on audit_logs
alter table public.audit_logs enable row level security;

-- ============================================================================
-- 3. Business Profiles Table (1:1 with workspaces)
--    Mandatory fields: business_name, email, phone, address (NOT NULL & non-empty)
-- ============================================================================
create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  business_name text not null check (trim(business_name) <> ''),
  legal_name text null,
  email text not null check (trim(email) <> '' and email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  phone text not null check (trim(phone) <> ''),
  whatsapp_number text null,
  address text not null check (trim(address) <> ''),
  logo_url text null,
  website_url text null,
  tax_id text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_business_profiles_workspace unique (workspace_id)
);

create trigger trg_business_profiles_updated_at
  before update on public.business_profiles
  for each row
  execute function private.set_updated_at();

-- Enable RLS on business_profiles
alter table public.business_profiles enable row level security;

-- ============================================================================
-- 4. Bank Accounts Table (1:N with workspaces)
-- ============================================================================
create table if not exists public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  bank_name text not null check (trim(bank_name) <> ''),
  account_number text not null check (trim(account_number) <> ''),
  account_holder_name text not null check (trim(account_holder_name) <> ''),
  branch text null,
  is_default boolean not null default false,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'ARCHIVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Partial unique index: at most one active default bank account per workspace
create unique index if not exists idx_bank_accounts_single_active_default
  on public.bank_accounts (workspace_id)
  where (is_default = true and status = 'ACTIVE');

-- Foreign key lookup index
create index if not exists idx_bank_accounts_workspace_id
  on public.bank_accounts (workspace_id);

create trigger trg_bank_accounts_updated_at
  before update on public.bank_accounts
  for each row
  execute function private.set_updated_at();

-- Enable RLS on bank_accounts
alter table public.bank_accounts enable row level security;

-- ============================================================================
-- 5. Concurrency-Safe Bank Account Invariant Enforcement
--    Rule:
--      0 active accounts -> 0 default allowed
--      1+ active accounts -> exactly 1 active account must be default
--    Recursion-safe via pg_trigger_depth() check for nested normalization updates.
-- ============================================================================
create or replace function private.enforce_bank_account_invariants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_other_active_count integer;
  v_active_default_exists boolean;
begin
  -- Recursion guard: Internal updates (such as unsetting previous default) execute at depth > 1
  -- and must be permitted without triggering mutual re-validation.
  if pg_trigger_depth() > 1 then
    return coalesce(new, old);
  end if;

  v_workspace_id := coalesce(new.workspace_id, old.workspace_id);

  -- Serialize bank account mutations for this workspace to prevent race conditions
  perform 1
  from public.workspaces
  where id = v_workspace_id
  for update;

  if tg_op = 'INSERT' then
    if new.status = 'ACTIVE' then
      select count(*)
      into v_other_active_count
      from public.bank_accounts
      where workspace_id = v_workspace_id
        and status = 'ACTIVE';

      if v_other_active_count = 0 then
        -- First active account in workspace MUST be default
        new.is_default := true;
      elsif new.is_default = true then
        -- New account explicitly marked default: atomically unset existing default
        update public.bank_accounts
        set is_default = false, updated_at = now()
        where workspace_id = v_workspace_id
          and is_default = true
          and status = 'ACTIVE';
      end if;
    else
      -- Archived account cannot be default
      new.is_default := false;
    end if;
    return new;

  elsif tg_op = 'UPDATE' then
    -- Case A: Transitioning from ACTIVE to ARCHIVED
    if new.status = 'ARCHIVED' and old.status = 'ACTIVE' then
      if old.is_default = true then
        select count(*)
        into v_other_active_count
        from public.bank_accounts
        where workspace_id = v_workspace_id
          and id <> new.id
          and status = 'ACTIVE';

        if v_other_active_count > 0 then
          raise exception 'Cannot archive default bank account while other active bank accounts exist. Please designate another account as default first.';
        else
          -- Last remaining active account being archived: allow transition to zero-default state
          new.is_default := false;
        end if;
      else
        new.is_default := false;
      end if;
      return new;
    end if;

    -- Case B: Transitioning from ARCHIVED to ACTIVE
    if new.status = 'ACTIVE' and old.status = 'ARCHIVED' then
      select count(*), exists (
        select 1 from public.bank_accounts
        where workspace_id = v_workspace_id and id <> new.id and status = 'ACTIVE' and is_default = true
      )
      into v_other_active_count, v_active_default_exists
      from public.bank_accounts
      where workspace_id = v_workspace_id
        and id <> new.id
        and status = 'ACTIVE';

      if v_other_active_count = 0 then
        -- Sole active account automatically becomes default
        new.is_default := true;
      elsif new.is_default = true then
        -- Explicitly reactivated as default: unset other default
        update public.bank_accounts
        set is_default = false, updated_at = now()
        where workspace_id = v_workspace_id
          and id <> new.id
          and is_default = true
          and status = 'ACTIVE';
      elsif not v_active_default_exists then
        -- Active accounts exist but none is default: force default
        new.is_default := true;
      else
        -- Active accounts exist with a default, and reactivated account is not default: keep is_default = false
        new.is_default := false;
      end if;
      return new;
    end if;

    -- Case C: Remains ACTIVE
    if new.status = 'ACTIVE' and old.status = 'ACTIVE' then
      -- Attempting to unset default directly without designating another account
      if old.is_default = true and new.is_default = false then
        select count(*)
        into v_other_active_count
        from public.bank_accounts
        where workspace_id = v_workspace_id
          and id <> new.id
          and status = 'ACTIVE';

        if v_other_active_count > 0 then
          raise exception 'Cannot unset default status. Exactly one active bank account must be designated as default.';
        else
          new.is_default := true;
        end if;
      end if;

      -- Setting an active account to default: atomically unset existing default
      if new.is_default = true and old.is_default = false then
        update public.bank_accounts
        set is_default = false, updated_at = now()
        where workspace_id = v_workspace_id
          and id <> new.id
          and is_default = true
          and status = 'ACTIVE';
      end if;
      return new;
    end if;

    -- Case D: Remains ARCHIVED
    if new.status = 'ARCHIVED' then
      new.is_default := false;
      return new;
    end if;

    return new;

  elsif tg_op = 'DELETE' then
    if old.is_default = true then
      select count(*)
      into v_other_active_count
      from public.bank_accounts
      where workspace_id = v_workspace_id
        and id <> old.id
        and status = 'ACTIVE';

      if v_other_active_count > 0 then
        raise exception 'Cannot delete default bank account while other active accounts exist. Please designate another account as default or archive it.';
      end if;
    end if;
    return old;
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_bank_account_invariants() from public, anon, authenticated;

create trigger trg_bank_accounts_invariants
  before insert or update or delete on public.bank_accounts
  for each row
  execute function private.enforce_bank_account_invariants();

-- ============================================================================
-- 6. App Settings Table (1:N with workspaces, unique per key)
-- ============================================================================
create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  key text not null check (trim(key) <> ''),
  value jsonb not null default '{}'::jsonb,
  description text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_app_settings_workspace_key unique (workspace_id, key)
);

-- Foreign key lookup index
create index if not exists idx_app_settings_workspace_id
  on public.app_settings (workspace_id);

create trigger trg_app_settings_updated_at
  before update on public.app_settings
  for each row
  execute function private.set_updated_at();

-- Enable RLS on app_settings
alter table public.app_settings enable row level security;

-- ============================================================================
-- 7. Automatic Settings Audit Trigger Function
--    Generates immutable audit_logs entries for mutations to settings tables
--    and authoritative workspace defaults (currency, timezone, locale, name).
--    Explicit TG_OP branching; returns NULL for AFTER ROW triggers.
-- ============================================================================
create or replace function private.log_settings_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_actor_id uuid;
  v_entity_id uuid;
  v_before_state jsonb;
  v_after_state jsonb;
begin
  v_actor_id := (select auth.uid());

  if tg_op = 'INSERT' then
    if tg_table_name = 'workspaces' then
      v_workspace_id := new.id;
    else
      v_workspace_id := new.workspace_id;
    end if;
    v_entity_id := new.id;
    v_before_state := null;
    v_after_state := to_jsonb(new);

  elsif tg_op = 'UPDATE' then
    if tg_table_name = 'workspaces' then
      v_workspace_id := new.id;
    else
      v_workspace_id := new.workspace_id;
    end if;
    v_entity_id := new.id;
    v_before_state := to_jsonb(old);
    v_after_state := to_jsonb(new);

  elsif tg_op = 'DELETE' then
    if tg_table_name = 'workspaces' then
      v_workspace_id := old.id;
    else
      v_workspace_id := old.workspace_id;
    end if;
    v_entity_id := old.id;
    v_before_state := to_jsonb(old);
    v_after_state := null;
  end if;

  insert into public.audit_logs (
    workspace_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    before_state,
    after_state
  ) values (
    v_workspace_id,
    v_actor_id,
    tg_op,
    tg_table_name,
    v_entity_id,
    v_before_state,
    v_after_state
  );

  return null;
end;
$$;

revoke all on function private.log_settings_audit() from public, anon, authenticated;

-- Attach audit triggers to settings tables
create trigger trg_audit_business_profiles
  after insert or update or delete on public.business_profiles
  for each row
  execute function private.log_settings_audit();

create trigger trg_audit_bank_accounts
  after insert or update or delete on public.bank_accounts
  for each row
  execute function private.log_settings_audit();

create trigger trg_audit_app_settings
  after insert or update or delete on public.app_settings
  for each row
  execute function private.log_settings_audit();

-- Attach audit trigger to authoritative workspaces operational defaults
create trigger trg_audit_workspaces_defaults
  after update on public.workspaces
  for each row
  when (
    old.currency is distinct from new.currency
    or old.timezone is distinct from new.timezone
    or old.locale is distinct from new.locale
    or old.name is distinct from new.name
  )
  execute function private.log_settings_audit();

-- ============================================================================
-- 8. Row Level Security Policies
--    Rules:
--      Permissive policies: Gated by active OWNER in caller's workspace
--      Restrictive policies: Enforce AAL2 for all sensitive mutations
--      DELETE: Denied (physical deletion restricted; archival preferred)
--      AUDIT_LOGS: SELECT only for authenticated active OWNER; client writes denied
-- ============================================================================

-- 8.1 business_profiles RLS
create policy business_profiles_owner_select on public.business_profiles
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

create policy business_profiles_owner_insert on public.business_profiles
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

create policy business_profiles_owner_update on public.business_profiles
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

create policy business_profiles_mfa_restrictive_insert on public.business_profiles
  as restrictive
  for insert to authenticated
  with check (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  );

create policy business_profiles_mfa_restrictive_update on public.business_profiles
  as restrictive
  for update to authenticated
  using (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  );

-- 8.2 bank_accounts RLS
create policy bank_accounts_owner_select on public.bank_accounts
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

create policy bank_accounts_owner_insert on public.bank_accounts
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

create policy bank_accounts_owner_update on public.bank_accounts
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

create policy bank_accounts_mfa_restrictive_insert on public.bank_accounts
  as restrictive
  for insert to authenticated
  with check (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  );

create policy bank_accounts_mfa_restrictive_update on public.bank_accounts
  as restrictive
  for update to authenticated
  using (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  );

-- 8.3 app_settings RLS
create policy app_settings_owner_select on public.app_settings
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

create policy app_settings_owner_insert on public.app_settings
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

create policy app_settings_owner_update on public.app_settings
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

create policy app_settings_mfa_restrictive_insert on public.app_settings
  as restrictive
  for insert to authenticated
  with check (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  );

create policy app_settings_mfa_restrictive_update on public.app_settings
  as restrictive
  for update to authenticated
  using (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  );

-- 8.4 workspaces Restrictive AAL2 Policy for Operational Defaults
-- Gated by existing workspaces_owner_update permissive policy AND this restrictive AAL2 check
create policy workspaces_mfa_restrictive_update on public.workspaces
  as restrictive
  for update to authenticated
  using (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
  );

-- 8.5 audit_logs RLS (Select only for Owner; zero write policies for clients)
create policy audit_logs_owner_select on public.audit_logs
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

-- Note: NO INSERT, UPDATE, or DELETE policies are granted on public.audit_logs.
-- Client-side direct tampering is prevented; writes occur exclusively via trusted database triggers.

-- ============================================================================
-- 9. Explicit Privilege Hardening & Grants Audit
--    Strips default public/anon/authenticated privileges and grants only
--    explicitly permitted operations to authenticated.
-- ============================================================================

-- 9.1 Existing tables privilege normalization
revoke all on table public.workspaces from public, anon, authenticated;
grant select, update on table public.workspaces to authenticated;

revoke all on table public.user_profiles from public, anon, authenticated;
grant select, update on table public.user_profiles to authenticated;

-- 9.2 Foundation settings & audit tables privilege normalization
revoke all on table public.business_profiles from public, anon, authenticated;
grant select, insert, update on table public.business_profiles to authenticated;

revoke all on table public.bank_accounts from public, anon, authenticated;
grant select, insert, update on table public.bank_accounts to authenticated;

revoke all on table public.app_settings from public, anon, authenticated;
grant select, insert, update on table public.app_settings to authenticated;

revoke all on table public.audit_logs from public, anon, authenticated;
grant select on table public.audit_logs to authenticated;
