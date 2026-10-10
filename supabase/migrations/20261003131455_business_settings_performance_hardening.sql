-- =============================================================================
-- Migration: 20261003131500_business_settings_performance_hardening.sql
-- Module: Business Settings & Operational Foundation (Batch 1.4B2B)
-- Purpose: Resolve Supabase Performance Advisor auth_rls_initplan warnings
--          and index covering gap for audit_logs(actor_id).
-- 
-- Modifications:
-- 1. Replace 7 restrictive MFA policies across workspaces, business_profiles,
--    bank_accounts, and app_settings with subquery-isolated auth.jwt() initplan:
--    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
-- 2. Add covering index idx_audit_logs_actor_id on audit_logs(actor_id).
-- =============================================================================

-- =============================================================================
-- 1. Optimize Restrictive AAL2 MFA Policies (auth_rls_initplan resolution)
-- =============================================================================

-- 1.1 business_profiles Restrictive MFA Policies
drop policy if exists business_profiles_mfa_restrictive_insert on public.business_profiles;
create policy business_profiles_mfa_restrictive_insert on public.business_profiles
  as restrictive
  for insert to authenticated
  with check (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  );

drop policy if exists business_profiles_mfa_restrictive_update on public.business_profiles;
create policy business_profiles_mfa_restrictive_update on public.business_profiles
  as restrictive
  for update to authenticated
  using (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  );

-- 1.2 bank_accounts Restrictive MFA Policies
drop policy if exists bank_accounts_mfa_restrictive_insert on public.bank_accounts;
create policy bank_accounts_mfa_restrictive_insert on public.bank_accounts
  as restrictive
  for insert to authenticated
  with check (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  );

drop policy if exists bank_accounts_mfa_restrictive_update on public.bank_accounts;
create policy bank_accounts_mfa_restrictive_update on public.bank_accounts
  as restrictive
  for update to authenticated
  using (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  );

-- 1.3 app_settings Restrictive MFA Policies
drop policy if exists app_settings_mfa_restrictive_insert on public.app_settings;
create policy app_settings_mfa_restrictive_insert on public.app_settings
  as restrictive
  for insert to authenticated
  with check (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  );

drop policy if exists app_settings_mfa_restrictive_update on public.app_settings;
create policy app_settings_mfa_restrictive_update on public.app_settings
  as restrictive
  for update to authenticated
  using (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  );

-- 1.4 workspaces Restrictive MFA Policy (Operational Defaults)
drop policy if exists workspaces_mfa_restrictive_update on public.workspaces;
create policy workspaces_mfa_restrictive_update on public.workspaces
  as restrictive
  for update to authenticated
  using (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  )
  with check (
    coalesce(((select auth.jwt()) ->> 'aal'), 'aal1') = 'aal2'
  );

-- =============================================================================
-- 2. Foreign Key Covering Index for audit_logs.actor_id
-- =============================================================================

create index if not exists idx_audit_logs_actor_id
  on public.audit_logs (actor_id);
