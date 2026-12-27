-- RUANG DIGITAL — Telling practice documents from real ones (OWNER, 27 December 2026)
-- A practice invoice or quotation carries a mark, takes its number from its own series (UJI-INV-, UJI-QT-) and is left out of every total.
-- Marking or removing a document gives its number back when no later document uses the series, so practice never uses up a real number.

alter table public.invoices add column is_practice boolean not null default false;
alter table public.quotations add column is_practice boolean not null default false;

insert into public.number_sequences (workspace_id, sequence_key, prefix, next_value, padding)
select w.id, s.key, s.prefix, 1, 4 from public.workspaces w cross join (values ('INVOICE_PRACTICE', 'UJI-INV-'), ('QUOTATION_PRACTICE', 'UJI-QT-')) s(key, prefix)
on conflict (workspace_id, sequence_key) do nothing;

create or replace view public.invoice_overview with (security_invoker = true) as
select i.id, i.workspace_id, i.client_id, i.quotation_version_id, i.invoice_number, i.status, i.due_date, i.notes, i.total, i.public_token, i.issued_at, i.voided_at, i.void_reason, i.created_at, i.updated_at, i.created_by, c.name as client_name, c.phone as client_phone, s.paid, i.total - s.paid as balance,
  case
    when i.status in ('DRAFT', 'VOID') then i.status
    when s.paid >= i.total then 'PAID'
    when i.due_date < (now() at time zone 'Asia/Jakarta')::date then 'OVERDUE'
    when s.paid > 0 then 'PARTIALLY_PAID'
    else 'ISSUED'
  end as payment_status, i.is_practice
from public.invoices i
join public.clients c on c.id = i.client_id
cross join lateral (
  select coalesce(sum(a.amount), 0) as paid from public.payment_allocations a
  join public.payments p on p.id = a.payment_id and p.status = 'VALID' where a.invoice_id = i.id
) s;
create function private.release_document_numbers(p_workspace uuid, p_key text) returns void
language sql security definer set search_path = '' as $$
  update public.number_sequences s set updated_at = now(), next_value = least(s.next_value, 1 + coalesce((
    select max(substr(n.number, char_length(s.prefix) + 1)::bigint) from (
      select invoice_number as number from public.invoices where workspace_id = p_workspace
      union all select quotation_number from public.quotations where workspace_id = p_workspace) n
    where left(n.number, char_length(s.prefix)) = s.prefix and substr(n.number, char_length(s.prefix) + 1) ~ '^[0-9]+$'), 0))
  where s.workspace_id = p_workspace and s.sequence_key = p_key;
$$;

-- The identity guard steps aside only inside the functions of this file and the removal functions, for one transaction.
create or replace trigger trg_quotations_identity before insert or update on public.quotations for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.set_quotations_identity();

create function private.set_invoice_practice(p_workspace uuid, p_id uuid, p_practice boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_before public.invoices%rowtype; v_after public.invoices%rowtype; v_number text;
begin
  select * into v_before from public.invoices where id = p_id and workspace_id = p_workspace for update;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
  if v_before.is_practice = p_practice then return; end if;
  if p_practice and exists (select 1 from public.gateway_transactions where invoice_id = p_id and environment = 'PRODUCTION' and status <> 'FAILED') then
    raise exception 'Invoice with real money cannot be a practice invoice.' using errcode = 'P0001';
  end if;
  if not p_practice and exists (select 1 from public.quotation_versions v join public.quotations q on q.id = v.quotation_id where v.id = v_before.quotation_version_id and q.is_practice) then
    raise exception 'The quotation is still a practice quotation.' using errcode = 'P0001';
  end if;
  v_number := v_before.invoice_number;
  if v_number is not null then v_number := private.allocate_document_number(p_workspace, case when p_practice then 'INVOICE_PRACTICE' else 'INVOICE' end); end if;
  perform set_config('app.removing_document', 'on', true);
  update public.invoices set is_practice = p_practice, invoice_number = v_number, updated_at = now() where id = p_id returning * into v_after;
  -- Payments typed in by the owner follow the invoice; what the gateway reported keeps its own mark.
  update public.payments set is_test = p_practice where gateway_order_id is null and id in (select payment_id from public.payment_allocations where invoice_id = p_id);
  perform set_config('app.removing_document', 'off', true);
  perform private.release_document_numbers(p_workspace, case when p_practice then 'INVOICE' else 'INVOICE_PRACTICE' end);
  if v_after.status = 'ISSUED' then perform private.assert_quotation_billing(p_id); end if;
  perform private.audit_finance(p_workspace, case when p_practice then 'MARK_PRACTICE' else 'MARK_REAL' end, 'invoices', p_id, to_jsonb(v_before), to_jsonb(v_after));
end;
$$;

-- Invoices made from the quotation follow it. A quotation with a project behind it is real work.
create function private.set_quotation_practice(p_workspace uuid, p_id uuid, p_practice boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_before public.quotations%rowtype; v_after public.quotations%rowtype; v_number text; v_invoice uuid;
begin
  select * into v_before from public.quotations where id = p_id and workspace_id = p_workspace for update;
  if not found then raise exception 'Quotation not found.' using errcode = 'P0001'; end if;
  if v_before.is_practice = p_practice then return; end if;
  if p_practice and exists (select 1 from public.projects j join public.quotation_versions v on v.id = j.quotation_version_id where v.quotation_id = p_id) then
    raise exception 'Quotation in use by a project.' using errcode = 'P0001';
  end if;
  v_number := v_before.quotation_number;
  if v_number is not null then v_number := private.allocate_document_number(p_workspace, case when p_practice then 'QUOTATION_PRACTICE' else 'QUOTATION' end); end if;
  perform set_config('app.removing_document', 'on', true);
  update public.quotations set is_practice = p_practice, quotation_number = v_number, updated_at = now(), updated_by = (select auth.uid()) where id = p_id returning * into v_after;
  perform set_config('app.removing_document', 'off', true);
  perform private.release_document_numbers(p_workspace, case when p_practice then 'QUOTATION' else 'QUOTATION_PRACTICE' end);
  perform private.audit_finance(p_workspace, case when p_practice then 'MARK_PRACTICE' else 'MARK_REAL' end, 'quotations', p_id, to_jsonb(v_before), to_jsonb(v_after));
  for v_invoice in select i.id from public.invoices i join public.quotation_versions v on v.id = i.quotation_version_id where v.quotation_id = p_id and i.is_practice <> p_practice order by i.created_at loop
    perform private.set_invoice_practice(p_workspace, v_invoice, p_practice);
  end loop;
end;
$$;

create function public.mark_practice(p_kind text, p_id uuid, p_practice boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin
  if p_practice is null then raise exception 'Invalid mark.' using errcode = 'P0001'; end if;
  if p_kind = 'invoice' then perform private.set_invoice_practice(v_workspace, p_id, p_practice);
  elsif p_kind = 'quotation' then perform private.set_quotation_practice(v_workspace, p_id, p_practice);
  else raise exception 'Invalid mark.' using errcode = 'P0001'; end if;
end;
$$;

revoke all on function private.release_document_numbers(uuid, text), private.set_invoice_practice(uuid, uuid, boolean), private.set_quotation_practice(uuid, uuid, boolean), public.mark_practice(text, uuid, boolean) from public, anon, authenticated, service_role;
grant execute on function public.mark_practice(text, uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- The functions below are unchanged except for the practice mark.
-- ---------------------------------------------------------------------------
create or replace function private.assert_quotation_billing(p_invoice_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_invoice public.invoices%rowtype; v_quotation uuid; v_limit numeric; v_billed numeric;
begin
  select * into v_invoice from public.invoices where id = p_invoice_id;
  if v_invoice.quotation_version_id is null then return; end if;
  select quotation_id, total into v_quotation, v_limit from public.quotation_versions where id = v_invoice.quotation_version_id;
  perform 1 from public.quotations where id = v_quotation for update;
  select coalesce(sum(i.total), 0) into v_billed from public.invoices i
  join public.quotation_versions v on v.id = i.quotation_version_id
  where v.quotation_id = v_quotation and i.status <> 'VOID' and i.is_practice = v_invoice.is_practice;
  if v_billed > v_limit then
    raise exception 'Invoice total exceeds the quotation: billed %, agreed %.', v_billed, v_limit using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.create_invoice_from_quotation(p_version_id uuid, p_percent numeric, p_due_date date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_workspace uuid := private.require_owner_workspace();
  v_version public.quotation_versions%rowtype; v_quote public.quotations%rowtype;
  v_billed numeric; v_amount numeric; v_id uuid; v_label text;
begin
  select * into v_version from public.quotation_versions where id = p_version_id;
  select * into v_quote from public.quotations where id = v_version.quotation_id and workspace_id = v_workspace for update;
  if v_quote.id is null then raise exception 'Quotation version not found.' using errcode = 'P0001'; end if;
  if v_version.status not in ('ISSUED', 'SENT', 'NEGOTIATION', 'ACCEPTED') then raise exception 'Quotation must be issued before billing.' using errcode = 'P0001'; end if;
  if v_quote.client_id is null then raise exception 'Quotation needs a client before billing.' using errcode = 'P0001'; end if;
  if p_percent is not null and (p_percent <= 0 or p_percent > 100) then raise exception 'Invalid billing percentage.' using errcode = 'P0001'; end if;
  select coalesce(sum(i.total), 0) into v_billed from public.invoices i
  join public.quotation_versions v on v.id = i.quotation_version_id
  where v.quotation_id = v_quote.id and i.status <> 'VOID' and i.is_practice = v_quote.is_practice;
  v_amount := case when p_percent is null then v_version.total - v_billed else round(v_version.total * p_percent / 100) end;
  if v_amount <= 0 then raise exception 'Quotation is already fully billed.' using errcode = 'P0001'; end if;
  v_label := case when p_percent is null and v_billed > 0 then 'Pelunasan' when p_percent is null or p_percent = 100 then 'Pembayaran penuh' else 'Uang muka ' || trim(to_char(p_percent, 'FM990.##'), '.') || '%' end;
  insert into public.invoices (workspace_id, client_id, quotation_version_id, due_date, created_by, is_practice)
  values (v_workspace, v_quote.client_id, v_version.id, p_due_date, (select auth.uid()), v_quote.is_practice) returning id into v_id;
  insert into public.invoice_items (invoice_id, description, quantity, unit, unit_price, sort_order)
  values (v_id, v_label || ' untuk penawaran ' || v_quote.quotation_number || ' versi ' || v_version.version_number, 1, 'paket', v_amount, 1);
  update public.invoices set total = v_amount where id = v_id;
  perform private.assert_quotation_billing(v_id);
  return v_id;
end;
$$;

create or replace function public.issue_invoice(p_invoice_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_before public.invoices%rowtype; v_after public.invoices%rowtype;
begin
  select * into v_before from public.invoices where id = p_invoice_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
  if v_before.status = 'ISSUED' then return v_before.invoice_number; end if;
  if v_before.status <> 'DRAFT' then raise exception 'Only draft invoices can be issued.' using errcode = 'P0001'; end if;
  if v_before.due_date is null then raise exception 'Invoice needs a due date.' using errcode = 'P0001'; end if;
  if v_before.total <= 0 or v_before.total <> trunc(v_before.total) then raise exception 'Invoice total must be a whole rupiah amount above zero.' using errcode = 'P0001'; end if;
  perform private.assert_quotation_billing(p_invoice_id);
  update public.invoices set status = 'ISSUED', invoice_number = private.allocate_document_number(v_workspace, case when v_before.is_practice then 'INVOICE_PRACTICE' else 'INVOICE' end), issued_at = now(), updated_at = now()
  where id = p_invoice_id returning * into v_after;
  perform private.audit_finance(v_workspace, 'ISSUE', 'invoices', p_invoice_id, to_jsonb(v_before), to_jsonb(v_after));
  return v_after.invoice_number;
end;
$$;

create or replace function public.record_invoice_payment(p_request_id uuid, p_invoice_id uuid, p_amount numeric, p_method text, p_paid_on date, p_reference text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_invoice public.invoices%rowtype; v_payment public.payments%rowtype;
begin
  if p_request_id is null or p_method is null or p_method not in ('BANK_TRANSFER', 'CASH', 'OTHER') then raise exception 'Invalid payment.' using errcode = 'P0001'; end if;
  if p_paid_on is null or p_paid_on > (now() at time zone 'Asia/Jakarta')::date then raise exception 'Payment date cannot be in the future.' using errcode = 'P0001'; end if;
  select * into v_invoice from public.invoices where id = p_invoice_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
  select * into v_payment from public.payments where request_id = p_request_id and workspace_id = v_workspace;
  if found then return v_payment.id; end if;
  if v_invoice.status <> 'ISSUED' then raise exception 'Only issued invoices accept payments.' using errcode = 'P0001'; end if;
  if p_amount is null or p_amount <= 0 or p_amount <> trunc(p_amount) then raise exception 'Payment must be a whole rupiah amount above zero.' using errcode = 'P0001'; end if;
  if p_amount > v_invoice.total - private.invoice_paid(p_invoice_id) then raise exception 'Payment exceeds the invoice balance.' using errcode = 'P0001'; end if;
  insert into public.payments (workspace_id, client_id, amount, method, paid_at, reference, request_id, created_by, is_test)
  values (v_workspace, v_invoice.client_id, p_amount, p_method, p_paid_on::timestamp at time zone 'Asia/Jakarta', nullif(trim(p_reference), ''), p_request_id, (select auth.uid()), v_invoice.is_practice)
  returning * into v_payment;
  insert into public.payment_allocations (payment_id, invoice_id, amount) values (v_payment.id, p_invoice_id, p_amount);
  perform private.audit_finance(v_workspace, 'RECORD', 'payments', v_payment.id, null, to_jsonb(v_payment));
  return v_payment.id;
end;
$$;

create or replace function public.begin_gateway_payment(p_token text, p_environment text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_invoice public.invoices%rowtype; v_balance numeric; v_tx public.gateway_transactions%rowtype; v_client public.clients%rowtype;
begin
  select * into v_invoice from public.invoices where public_token = p_token for update;
  if not found or v_invoice.status <> 'ISSUED' or (v_invoice.is_practice and p_environment <> 'SANDBOX') then raise exception 'Invoice is not payable.' using errcode = 'P0001'; end if;
  v_balance := v_invoice.total - private.invoice_paid(v_invoice.id);
  if v_balance <= 0 then raise exception 'Invoice is already paid.' using errcode = 'P0001'; end if;
  select * into v_client from public.clients where id = v_invoice.client_id;
  select * into v_tx from public.gateway_transactions
  where invoice_id = v_invoice.id and status = 'PENDING' and environment = p_environment and amount = v_balance and redirect_url is not null and created_at > now() - interval '23 hours'
  order by created_at desc limit 1;
  if not found then
    if (select count(*) from public.gateway_transactions where invoice_id = v_invoice.id and created_at > now() - interval '1 hour') >= 10 then
      raise exception 'Too many payment attempts.' using errcode = 'P0001';
    end if;
    insert into public.gateway_transactions (order_id, workspace_id, invoice_id, environment, amount)
    values (v_invoice.invoice_number || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), v_invoice.workspace_id, v_invoice.id, p_environment, v_balance)
    returning * into v_tx;
  end if;
  return jsonb_build_object('order_id', v_tx.order_id, 'amount', v_tx.amount, 'redirect_url', v_tx.redirect_url, 'invoice_number', v_invoice.invoice_number,
    'client_name', v_client.name, 'client_email', v_client.email, 'client_phone', v_client.phone);
end;
$$;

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
  v_practice boolean;
begin
  select workspace_id, quotation_number, is_practice
    into v_workspace_id, v_current_number, v_practice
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

  v_new_number := private.allocate_document_number(v_workspace_id, case when v_practice then 'QUOTATION_PRACTICE' else 'QUOTATION' end);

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

create or replace function public.delete_invoice(p_invoice_id uuid) returns void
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
  perform private.release_document_numbers(v_workspace, case when v_invoice.is_practice then 'INVOICE_PRACTICE' else 'INVOICE' end);
  perform private.audit_finance(v_workspace, 'DELETE', 'invoices', p_invoice_id, to_jsonb(v_invoice) || jsonb_build_object('items', v_items), null);
end;
$$;

create or replace function public.delete_quotation(p_quotation_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_quote public.quotations%rowtype; v_versions jsonb;
begin
  select * into v_quote from public.quotations where id = p_quotation_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Quotation not found.' using errcode = 'P0001'; end if;
  perform 1 from public.quotation_versions where quotation_id = p_quotation_id for update;
  if not v_quote.is_practice and exists (select 1 from public.quotation_versions where quotation_id = p_quotation_id and status = 'ACCEPTED') then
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
  perform private.release_document_numbers(v_workspace, case when v_quote.is_practice then 'QUOTATION_PRACTICE' else 'QUOTATION' end);
  perform private.audit_finance(v_workspace, 'DELETE', 'quotations', p_quotation_id, to_jsonb(v_quote) || jsonb_build_object('versions', v_versions), null);
end;
$$;
