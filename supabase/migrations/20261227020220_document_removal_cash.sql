-- RUANG DIGITAL — Removing practice documents, and money in/out that does not pass through an invoice (MASTER_PRD §26)
-- OWNER asked on 27 December 2026 for a way to delete a practice invoice and two practice quotations.
-- History stays protected: a document that touched real money, was agreed by a client, or has work behind it cannot be removed.

-- The guards step aside only inside the two functions below, for one transaction. No API role can set this or delete these rows directly.
create or replace trigger trg_invoices_guard before update or delete on public.invoices for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.guard_finance_history();
create or replace trigger trg_payments_guard before update or delete on public.payments for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.guard_finance_history();
create or replace trigger trg_payment_allocations_guard before update or delete on public.payment_allocations for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.guard_finance_history();
create or replace trigger trg_invoice_items_guard before insert or update or delete on public.invoice_items for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.guard_invoice_items();
create or replace trigger trg_quotations_prevent_delete before delete on public.quotations for each statement
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.prevent_quotations_hard_delete();
create or replace trigger trg_quotation_versions_prevent_delete before delete on public.quotation_versions for each statement
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.prevent_quotation_versions_hard_delete();
create or replace trigger trg_quotation_items_before before insert or update or delete on public.quotation_items for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.handle_quotation_item_mutation();
create or replace trigger trg_quotation_items_after_sync after insert or update or delete on public.quotation_items for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.handle_quotation_item_after_sync();

create function public.delete_invoice(p_invoice_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_invoice public.invoices%rowtype; v_items jsonb; v_payments uuid[];
begin
  select * into v_invoice from public.invoices where id = p_invoice_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
  select coalesce(array_agg(p.id), '{}') into v_payments from public.payments p
  where p.id in (select a.payment_id from public.payment_allocations a where a.invoice_id = p_invoice_id)
     or p.gateway_order_id in (select g.order_id from public.gateway_transactions g where g.invoice_id = p_invoice_id);
  if exists (select 1 from public.payments where id = any(v_payments) and not is_test)
    or exists (select 1 from public.gateway_transactions where invoice_id = p_invoice_id and environment = 'PRODUCTION' and status <> 'FAILED') then
    raise exception 'Invoice with real money cannot be removed.' using errcode = 'P0001';
  end if;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.sort_order), '[]') into v_items from public.invoice_items t where t.invoice_id = p_invoice_id;
  perform set_config('app.removing_document', 'on', true);
  delete from public.payment_allocations where payment_id = any(v_payments);
  delete from public.payments where id = any(v_payments);
  delete from public.gateway_transactions where invoice_id = p_invoice_id;
  delete from public.invoice_items where invoice_id = p_invoice_id;
  delete from public.invoices where id = p_invoice_id;
  perform set_config('app.removing_document', 'off', true);
  perform private.audit_finance(v_workspace, 'DELETE', 'invoices', p_invoice_id, to_jsonb(v_invoice) || jsonb_build_object('items', v_items), null);
end;
$$;

create function public.delete_quotation(p_quotation_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_quote public.quotations%rowtype; v_versions jsonb;
begin
  select * into v_quote from public.quotations where id = p_quotation_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Quotation not found.' using errcode = 'P0001'; end if;
  perform 1 from public.quotation_versions where quotation_id = p_quotation_id for update;
  if exists (select 1 from public.quotation_versions where quotation_id = p_quotation_id and status = 'ACCEPTED') then
    raise exception 'Agreed quotation cannot be removed.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.invoices i join public.quotation_versions v on v.id = i.quotation_version_id where v.quotation_id = p_quotation_id)
    or exists (select 1 from public.projects j join public.quotation_versions v on v.id = j.quotation_version_id where v.quotation_id = p_quotation_id) then
    raise exception 'Quotation in use cannot be removed.' using errcode = 'P0001';
  end if;
  select coalesce(jsonb_agg((to_jsonb(v) - 'public_token') || jsonb_build_object('items', (select coalesce(jsonb_agg(to_jsonb(t) order by t.sort_order), '[]') from public.quotation_items t where t.quotation_version_id = v.id)) order by v.version_number), '[]')
  into v_versions from public.quotation_versions v where v.quotation_id = p_quotation_id;
  perform set_config('app.removing_document', 'on', true);
  delete from public.quotation_items where quotation_version_id in (select id from public.quotation_versions where quotation_id = p_quotation_id);
  delete from public.quotation_versions where quotation_id = p_quotation_id;
  delete from public.quotations where id = p_quotation_id;
  perform set_config('app.removing_document', 'off', true);
  perform private.audit_finance(v_workspace, 'DELETE', 'quotations', p_quotation_id, to_jsonb(v_quote) || jsonb_build_object('versions', v_versions), null);
end;
$$;

-- Money that does not pass through an invoice: what was spent, and income such as sales on Lynk.id. Profit is always calculated, never typed.
create table public.cash_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  direction text not null check (direction in ('IN', 'OUT')),
  entry_date date not null check (entry_date >= '2020-01-01'),
  description text not null check (char_length(trim(description)) between 2 and 200),
  category text not null,
  amount numeric(18,2) not null check (amount > 0 and amount = trunc(amount)),
  project_id uuid null references public.projects(id) on delete restrict,
  note text null check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null default auth.uid() references auth.users(id) on delete set null,
  constraint cash_entries_category check (
    (direction = 'OUT' and category in ('DOMAIN_HOSTING', 'SUBSCRIPTION', 'ASSET', 'SERVICE', 'PROMOTION', 'TRANSPORT', 'FEE', 'OTHER'))
    or (direction = 'IN' and category in ('PRODUCT_SALE', 'OTHER')))
);
create index idx_cash_entries_workspace_date on public.cash_entries (workspace_id, entry_date desc);
create index idx_cash_entries_project on public.cash_entries (project_id) where project_id is not null;
create index idx_cash_entries_created_by on public.cash_entries (created_by);

create function private.track_cash_entry() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'DELETE' then
    if new.entry_date > (now() at time zone 'Asia/Jakarta')::date then raise exception 'Entry date cannot be in the future.' using errcode = 'P0001'; end if;
    new.updated_at := now();
    if tg_op = 'UPDATE' then new.direction := old.direction; end if;
  end if;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (coalesce(new.workspace_id, old.workspace_id), (select auth.uid()), case tg_op when 'INSERT' then 'CREATE' else tg_op end, 'cash_entries', coalesce(new.id, old.id),
    case when tg_op = 'INSERT' then null else to_jsonb(old) end, case when tg_op = 'DELETE' then null else to_jsonb(new) end);
  return coalesce(new, old);
end;
$$;
create trigger trg_cash_entry_track before insert or update or delete on public.cash_entries for each row execute function private.track_cash_entry();

alter table public.cash_entries enable row level security;
create policy owner_aal2_required on public.cash_entries as restrictive for all to authenticated
  using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy cash_entries_owner_all on public.cash_entries for all to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'))
  with check (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE')
    and (project_id is null or exists (select 1 from public.projects p where p.id = project_id)));
revoke all on table public.cash_entries from public, anon, authenticated, service_role;
grant select, delete on table public.cash_entries to authenticated;
grant insert (workspace_id, direction, entry_date, description, category, amount, project_id, note), update (entry_date, description, category, amount, project_id, note) on public.cash_entries to authenticated;

revoke all on function private.track_cash_entry(), public.delete_invoice(uuid), public.delete_quotation(uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_invoice(uuid), public.delete_quotation(uuid) to authenticated;
