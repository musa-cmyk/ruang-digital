-- RUANG DIGITAL — Batch 3.FT2: Atomic official quotation issuance
-- Depends on migration 20261007033000_services_quotations_foundation.sql.
-- This migration never modifies or replaces the applied FT1 foundation.
-- One owner-authorized RPC: DRAFT -> ISSUED and first official number assignment
-- are committed atomically, with an immutable audit record.

create function public.issue_quotation_version(p_version_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_workspace_id uuid;
  v_quote public.quotations%rowtype;
  v_before public.quotation_versions%rowtype;
  v_issued public.quotation_versions%rowtype;
  v_number text;
begin
  v_actor := (select auth.uid());
  if v_actor is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  select workspace_id into v_workspace_id
  from public.user_profiles
  where auth_user_id = v_actor
    and role = 'OWNER'
    and status = 'ACTIVE';

  if v_workspace_id is null then
    raise exception 'Unauthorized: active OWNER required.' using errcode = 'P0001';
  end if;

  if p_version_id is null then
    raise exception 'Quotation version is required.' using errcode = 'P0001';
  end if;

  -- Lock order is deliberate: quotation parent, then version.
  -- Concurrent issue calls serialize here; item mutations lock the version.
  select q.* into v_quote
  from public.quotations q
  join public.quotation_versions v on v.quotation_id = q.id
  where v.id = p_version_id
  for update of q;

  if not found then
    raise exception 'Quotation version not found.' using errcode = 'P0001';
  end if;

  if v_quote.workspace_id is distinct from v_workspace_id then
    raise exception 'Cross-workspace integrity violation: quotation not owned by caller.'
      using errcode = 'P0001';
  end if;

  select * into v_before
  from public.quotation_versions
  where id = p_version_id and quotation_id = v_quote.id
  for update;

  if not found then
    raise exception 'Quotation version not found.' using errcode = 'P0001';
  end if;

  -- Idempotent retry: never consume another official number or duplicate audit.
  if v_before.status = 'ISSUED' then
    return jsonb_build_object(
      'quotation', to_jsonb(v_quote),
      'version', to_jsonb(v_before)
    );
  end if;

  if v_before.status is distinct from 'DRAFT' then
    raise exception 'Only DRAFT quotation versions can be issued (current status: %).',
      v_before.status using errcode = 'P0001';
  end if;

  -- These are already enforced by FT1's constraints/triggers. Recheck under
  -- version lock so the issuance boundary is explicit and observable.
  if v_before.discount > v_before.subtotal
     or v_before.total is distinct from
        (v_before.subtotal - v_before.discount + v_before.tax) then
    raise exception 'Quotation commercial totals are inconsistent.'
      using errcode = 'P0001';
  end if;

  -- Trusted private helper increments the sequence only for a previously
  -- unnumbered parent. A V2 issuance reuses the parent's official number.
  v_number := private.assign_quotation_number(v_quote.id);

  update public.quotation_versions
  set status = 'ISSUED'
  where id = p_version_id
  returning * into v_issued;

  select * into v_quote from public.quotations where id = v_quote.id;

  if v_quote.quotation_number is distinct from v_number
     or v_issued.status is distinct from 'ISSUED' then
    raise exception 'Quotation issuance integrity check failed.'
      using errcode = 'P0001';
  end if;

  -- Append-only audit log, bypassing client INSERT denial only within this
  -- checked SECURITY DEFINER function. Failure rolls back status and number.
  insert into public.audit_logs (
    workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state
  ) values (
    v_workspace_id,
    v_actor,
    'ISSUE',
    'quotation_versions',
    p_version_id,
    jsonb_build_object('version', to_jsonb(v_before)),
    jsonb_build_object('version', to_jsonb(v_issued), 'quotation_number', v_number)
  );

  return jsonb_build_object(
    'quotation', to_jsonb(v_quote),
    'version', to_jsonb(v_issued)
  );
end;
$$;

-- Default function EXECUTE is granted to PUBLIC by PostgreSQL. Revoke it.
revoke all on function public.issue_quotation_version(uuid) from public, anon, authenticated;
grant execute on function public.issue_quotation_version(uuid) to authenticated;
