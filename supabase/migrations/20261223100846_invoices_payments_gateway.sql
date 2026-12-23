-- RUANG DIGITAL — Invoices, payments and automatic gateway settlement (MASTER_PRD §23, §24)
-- OWNER approved bringing the payment gateway into scope on 23 December 2026.
-- Tables are read-only through the API. Every write goes through a checked function below.

insert into public.number_sequences (workspace_id, sequence_key, prefix, next_value, padding)
select id, 'INVOICE', 'INV-', 1, 4 from public.workspaces
on conflict (workspace_id, sequence_key) do nothing;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  client_id uuid not null references public.clients(id) on delete restrict,
  quotation_version_id uuid null references public.quotation_versions(id) on delete restrict,
  invoice_number text null,
  status text not null default 'DRAFT' check (status in ('DRAFT', 'ISSUED', 'VOID')),
  due_date date null,
  notes text null check (char_length(notes) <= 2000),
  total numeric(18,2) not null default 0 check (total >= 0),
  public_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  issued_at timestamptz null,
  voided_at timestamptz null,
  void_reason text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null references auth.users(id) on delete set null,
  constraint invoices_number_unique unique (workspace_id, invoice_number),
  constraint invoices_issued_state check (status <> 'ISSUED' or (invoice_number is not null and issued_at is not null and due_date is not null)),
  constraint invoices_void_state check ((status = 'VOID') = (voided_at is not null))
);
create index idx_invoices_workspace_created on public.invoices (workspace_id, created_at desc);
create index idx_invoices_client on public.invoices (client_id);
create index idx_invoices_quotation_version on public.invoices (quotation_version_id) where quotation_version_id is not null;
create index idx_invoices_created_by on public.invoices (created_by);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 500),
  quantity numeric(12,3) not null check (quantity > 0),
  unit text not null check (char_length(trim(unit)) between 1 and 30),
  unit_price numeric(18,2) not null check (unit_price >= 0),
  total numeric(18,2) not null generated always as (round(quantity * unit_price, 2)) stored,
  sort_order integer not null default 0
);
create index idx_invoice_items_invoice on public.invoice_items (invoice_id, sort_order);

create table public.gateway_transactions (
  order_id text primary key check (order_id ~ '^[A-Za-z0-9_.~-]{1,50}$'),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  provider text not null default 'MIDTRANS' check (provider = 'MIDTRANS'),
  environment text not null check (environment in ('SANDBOX', 'PRODUCTION')),
  amount numeric(18,2) not null check (amount > 0 and amount = trunc(amount)),
  status text not null default 'PENDING' check (status in ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
  provider_status text null,
  provider_transaction_id text null,
  payment_type text null,
  redirect_url text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_gateway_transactions_invoice on public.gateway_transactions (invoice_id, created_at desc);
create index idx_gateway_transactions_workspace on public.gateway_transactions (workspace_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  client_id uuid not null references public.clients(id) on delete restrict,
  amount numeric(18,2) not null check (amount > 0 and amount = trunc(amount)),
  method text not null check (method in ('BANK_TRANSFER', 'CASH', 'OTHER', 'GATEWAY')),
  paid_at timestamptz not null,
  reference text null check (char_length(reference) <= 200),
  is_test boolean not null default false,
  status text not null default 'VALID' check (status in ('VALID', 'REVERSED')),
  reversed_at timestamptz null,
  reversal_reason text null,
  gateway_order_id text null unique references public.gateway_transactions(order_id) on delete restrict,
  request_id uuid null unique,
  created_at timestamptz not null default now(),
  created_by uuid null references auth.users(id) on delete set null,
  constraint payments_gateway_source check ((method = 'GATEWAY') = (gateway_order_id is not null)),
  constraint payments_reversal_state check ((status = 'REVERSED') = (reversed_at is not null and reversal_reason is not null))
);
create index idx_payments_workspace_paid on public.payments (workspace_id, paid_at desc);
create index idx_payments_client on public.payments (client_id);
create index idx_payments_created_by on public.payments (created_by);

create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric(18,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  constraint payment_allocations_unique unique (payment_id, invoice_id)
);
create index idx_payment_allocations_invoice on public.payment_allocations (invoice_id);

-- ---------------------------------------------------------------------------
-- History guards: officialized money records are corrected, never rewritten.
-- ---------------------------------------------------------------------------
create function private.guard_finance_history() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op in ('DELETE', 'TRUNCATE') then
    raise exception 'Finance records cannot be deleted. Void the invoice or reverse the payment.' using errcode = 'P0001';
  end if;
  if tg_table_name = 'invoices' then
    if old.status <> 'DRAFT' and (new.client_id, new.workspace_id, new.quotation_version_id, new.invoice_number, new.due_date, new.notes, new.total, new.public_token, new.issued_at)
      is distinct from (old.client_id, old.workspace_id, old.quotation_version_id, old.invoice_number, old.due_date, old.notes, old.total, old.public_token, old.issued_at) then
      raise exception 'Issued invoices are immutable.' using errcode = 'P0001';
    end if;
    if old.status = 'VOID' or (old.status = 'ISSUED' and new.status = 'DRAFT') then
      raise exception 'Invalid invoice status change.' using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'payments' then
    if old.status = 'REVERSED' or (to_jsonb(new) - array['status', 'reversed_at', 'reversal_reason']) is distinct from (to_jsonb(old) - array['status', 'reversed_at', 'reversal_reason']) then
      raise exception 'Recorded payments are immutable. Reverse and record again.' using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'payment_allocations' then
    raise exception 'Payment allocations are immutable.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create function private.guard_invoice_items() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if exists (select 1 from public.invoices where id = coalesce(new.invoice_id, old.invoice_id) and status <> 'DRAFT') then
    raise exception 'Issued invoices are immutable.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger trg_invoices_guard before update or delete on public.invoices for each row execute function private.guard_finance_history();
create trigger trg_payments_guard before update or delete on public.payments for each row execute function private.guard_finance_history();
create trigger trg_payment_allocations_guard before update or delete on public.payment_allocations for each row execute function private.guard_finance_history();
create trigger trg_invoice_items_guard before insert or update or delete on public.invoice_items for each row execute function private.guard_invoice_items();
create trigger trg_invoices_truncate before truncate on public.invoices for each statement execute function private.guard_finance_history();
create trigger trg_payments_truncate before truncate on public.payments for each statement execute function private.guard_finance_history();
create trigger trg_payment_allocations_truncate before truncate on public.payment_allocations for each statement execute function private.guard_finance_history();

-- ---------------------------------------------------------------------------
-- Derived payment state. Nothing here is ever typed by hand.
-- ---------------------------------------------------------------------------
create function private.invoice_paid(p_invoice_id uuid) returns numeric
language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(a.amount), 0) from public.payment_allocations a
  join public.payments p on p.id = a.payment_id and p.status = 'VALID'
  where a.invoice_id = p_invoice_id;
$$;

create view public.invoice_overview with (security_invoker = true) as
select i.*, c.name as client_name, c.phone as client_phone, s.paid, i.total - s.paid as balance,
  case
    when i.status in ('DRAFT', 'VOID') then i.status
    when s.paid >= i.total then 'PAID'
    when i.due_date < (now() at time zone 'Asia/Jakarta')::date then 'OVERDUE'
    when s.paid > 0 then 'PARTIALLY_PAID'
    else 'ISSUED'
  end as payment_status
from public.invoices i
join public.clients c on c.id = i.client_id
cross join lateral (
  select coalesce(sum(a.amount), 0) as paid from public.payment_allocations a
  join public.payments p on p.id = a.payment_id and p.status = 'VALID' where a.invoice_id = i.id
) s;

-- ---------------------------------------------------------------------------
-- Row security: the active OWNER with verified MFA may read. No API role writes.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['invoices', 'gateway_transactions', 'payments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = ''OWNER'' and up.status = ''ACTIVE''))', t || '_owner_select', t);
  end loop;
  foreach t in array array['invoice_items', 'payment_allocations'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (exists (select 1 from public.invoices i where i.id = invoice_id))', t || '_owner_select', t);
  end loop;
  foreach t in array array['invoices', 'invoice_items', 'gateway_transactions', 'payments', 'payment_allocations'] loop
    execute format('create policy owner_aal2_required on public.%I as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()))', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select on table public.%I to authenticated', t);
  end loop;
end;
$$;
revoke all on public.invoice_overview from public, anon, authenticated, service_role;
grant select on public.invoice_overview to authenticated;

-- ---------------------------------------------------------------------------
-- OWNER functions
-- ---------------------------------------------------------------------------
create function private.require_owner_workspace() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_workspace uuid;
begin
  if not private.has_owner_aal2() then
    raise exception 'Active OWNER with verified AAL2 required.' using errcode = '42501';
  end if;
  select workspace_id into strict v_workspace from public.user_profiles
  where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE';
  return v_workspace;
end;
$$;

create function private.audit_finance(p_workspace uuid, p_action text, p_entity text, p_id uuid, p_before jsonb, p_after jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (p_workspace, (select auth.uid()), p_action, p_entity, p_id, p_before - 'public_token', p_after - 'public_token');
$$;

-- All active invoices of one quotation together may not exceed the agreed version total.
create function private.assert_quotation_billing(p_invoice_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_invoice public.invoices%rowtype; v_quotation uuid; v_limit numeric; v_billed numeric;
begin
  select * into v_invoice from public.invoices where id = p_invoice_id;
  if v_invoice.quotation_version_id is null then return; end if;
  select quotation_id, total into v_quotation, v_limit from public.quotation_versions where id = v_invoice.quotation_version_id;
  perform 1 from public.quotations where id = v_quotation for update;
  select coalesce(sum(i.total), 0) into v_billed from public.invoices i
  join public.quotation_versions v on v.id = i.quotation_version_id
  where v.quotation_id = v_quotation and i.status <> 'VOID';
  if v_billed > v_limit then
    raise exception 'Invoice total exceeds the quotation: billed %, agreed %.', v_billed, v_limit using errcode = 'P0001';
  end if;
end;
$$;

-- p_items: [{"description","quantity","unit","unit_price"}]. Creates a draft, or replaces an existing draft.
create function public.save_invoice_draft(p_invoice_id uuid, p_client_id uuid, p_due_date date, p_notes text, p_items jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_id uuid := p_invoice_id; v_invoice public.invoices%rowtype;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'Invoice needs between 1 and 100 items.' using errcode = 'P0001';
  end if;
  if v_id is null then
    if not exists (select 1 from public.clients where id = p_client_id and workspace_id = v_workspace and status = 'ACTIVE') then
      raise exception 'Active client not found.' using errcode = 'P0001';
    end if;
    insert into public.invoices (workspace_id, client_id, due_date, notes, created_by)
    values (v_workspace, p_client_id, p_due_date, nullif(trim(p_notes), ''), (select auth.uid())) returning id into v_id;
  else
    select * into v_invoice from public.invoices where id = v_id and workspace_id = v_workspace for update;
    if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
    if v_invoice.status <> 'DRAFT' then raise exception 'Issued invoices are immutable.' using errcode = 'P0001'; end if;
    update public.invoices set due_date = p_due_date, notes = nullif(trim(p_notes), ''), updated_at = now() where id = v_id;
    delete from public.invoice_items where invoice_id = v_id;
  end if;
  insert into public.invoice_items (invoice_id, description, quantity, unit, unit_price, sort_order)
  select v_id, trim(item->>'description'), (item->>'quantity')::numeric, trim(item->>'unit'), (item->>'unit_price')::numeric, position
  from jsonb_array_elements(p_items) with ordinality as t(item, position);
  update public.invoices set total = (select sum(total) from public.invoice_items where invoice_id = v_id) where id = v_id;
  perform private.assert_quotation_billing(v_id);
  return v_id;
end;
$$;

-- p_percent null bills whatever has not been billed yet.
create function public.create_invoice_from_quotation(p_version_id uuid, p_percent numeric, p_due_date date) returns uuid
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
  where v.quotation_id = v_quote.id and i.status <> 'VOID';
  v_amount := case when p_percent is null then v_version.total - v_billed else round(v_version.total * p_percent / 100) end;
  if v_amount <= 0 then raise exception 'Quotation is already fully billed.' using errcode = 'P0001'; end if;
  v_label := case when p_percent is null and v_billed > 0 then 'Pelunasan' when p_percent is null or p_percent = 100 then 'Pembayaran penuh' else 'Uang muka ' || trim(to_char(p_percent, 'FM990.##'), '.') || '%' end;
  insert into public.invoices (workspace_id, client_id, quotation_version_id, due_date, created_by)
  values (v_workspace, v_quote.client_id, v_version.id, p_due_date, (select auth.uid())) returning id into v_id;
  insert into public.invoice_items (invoice_id, description, quantity, unit, unit_price, sort_order)
  values (v_id, v_label || ' untuk penawaran ' || v_quote.quotation_number || ' versi ' || v_version.version_number, 1, 'paket', v_amount, 1);
  update public.invoices set total = v_amount where id = v_id;
  perform private.assert_quotation_billing(v_id);
  return v_id;
end;
$$;

create function public.issue_invoice(p_invoice_id uuid) returns text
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
  update public.invoices set status = 'ISSUED', invoice_number = private.allocate_document_number(v_workspace, 'INVOICE'), issued_at = now(), updated_at = now()
  where id = p_invoice_id returning * into v_after;
  perform private.audit_finance(v_workspace, 'ISSUE', 'invoices', p_invoice_id, to_jsonb(v_before), to_jsonb(v_after));
  return v_after.invoice_number;
end;
$$;

create function public.void_invoice(p_invoice_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_before public.invoices%rowtype; v_after public.invoices%rowtype;
begin
  if char_length(trim(coalesce(p_reason, ''))) not between 3 and 500 then raise exception 'A reason is required.' using errcode = 'P0001'; end if;
  select * into v_before from public.invoices where id = p_invoice_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
  if v_before.status = 'VOID' then return; end if;
  if private.invoice_paid(p_invoice_id) > 0 then raise exception 'Invoice with a valid payment cannot be voided.' using errcode = 'P0001'; end if;
  update public.invoices set status = 'VOID', voided_at = now(), void_reason = trim(p_reason), updated_at = now() where id = p_invoice_id returning * into v_after;
  perform private.audit_finance(v_workspace, 'VOID', 'invoices', p_invoice_id, to_jsonb(v_before), to_jsonb(v_after));
end;
$$;

create function public.record_invoice_payment(p_request_id uuid, p_invoice_id uuid, p_amount numeric, p_method text, p_paid_on date, p_reference text) returns uuid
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
  insert into public.payments (workspace_id, client_id, amount, method, paid_at, reference, request_id, created_by)
  values (v_workspace, v_invoice.client_id, p_amount, p_method, p_paid_on::timestamp at time zone 'Asia/Jakarta', nullif(trim(p_reference), ''), p_request_id, (select auth.uid()))
  returning * into v_payment;
  insert into public.payment_allocations (payment_id, invoice_id, amount) values (v_payment.id, p_invoice_id, p_amount);
  perform private.audit_finance(v_workspace, 'RECORD', 'payments', v_payment.id, null, to_jsonb(v_payment));
  return v_payment.id;
end;
$$;

create function public.reverse_payment(p_payment_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_before public.payments%rowtype; v_after public.payments%rowtype;
begin
  if char_length(trim(coalesce(p_reason, ''))) not between 3 and 500 then raise exception 'A reason is required.' using errcode = 'P0001'; end if;
  select * into v_before from public.payments where id = p_payment_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Payment not found.' using errcode = 'P0001'; end if;
  if v_before.status = 'REVERSED' then return; end if;
  update public.payments set status = 'REVERSED', reversed_at = now(), reversal_reason = trim(p_reason) where id = p_payment_id returning * into v_after;
  perform private.audit_finance(v_workspace, 'REVERSE', 'payments', p_payment_id, to_jsonb(v_before), to_jsonb(v_after));
end;
$$;

-- ---------------------------------------------------------------------------
-- Website server functions (service_role only). The secret link token is the client's access.
-- ---------------------------------------------------------------------------
create function public.get_public_invoice(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'invoice_number', i.invoice_number, 'status', i.status, 'issued_at', i.issued_at, 'due_date', i.due_date, 'notes', i.notes,
    'total', i.total, 'paid', private.invoice_paid(i.id), 'client_name', c.name,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('description', t.description, 'quantity', t.quantity, 'unit', t.unit, 'unit_price', t.unit_price, 'total', t.total) order by t.sort_order), '[]') from public.invoice_items t where t.invoice_id = i.id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email) from public.business_profiles b where b.workspace_id = i.workspace_id),
    'bank', (select jsonb_build_object('bank_name', a.bank_name, 'account_number', a.account_number, 'account_holder_name', a.account_holder_name) from public.bank_accounts a where a.workspace_id = i.workspace_id and a.status = 'ACTIVE' and a.is_default),
    'pending_orders', (select coalesce(jsonb_agg(p.order_id), '[]') from (select g.order_id from public.gateway_transactions g where g.invoice_id = i.id and g.status = 'PENDING' and g.redirect_url is not null and g.created_at > now() - interval '3 days' order by g.created_at desc limit 3) p)
  )
  from public.invoices i join public.clients c on c.id = i.client_id
  where i.public_token = p_token and i.status <> 'DRAFT';
$$;

-- Reuses an open payment page for the same balance so a client cannot easily pay twice.
create function public.begin_gateway_payment(p_token text, p_environment text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_invoice public.invoices%rowtype; v_balance numeric; v_tx public.gateway_transactions%rowtype; v_client public.clients%rowtype;
begin
  select * into v_invoice from public.invoices where public_token = p_token for update;
  if not found or v_invoice.status <> 'ISSUED' then raise exception 'Invoice is not payable.' using errcode = 'P0001'; end if;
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

create function public.attach_gateway_page(p_order_id text, p_redirect_url text) returns void
language sql security definer set search_path = '' as $$
  update public.gateway_transactions set redirect_url = p_redirect_url, updated_at = now() where order_id = p_order_id and status = 'PENDING';
$$;

-- Safe to call repeatedly and out of order. Money that really arrived is always recorded, even when
-- the invoice was voided or already paid; the part that cannot be allocated stays visible as unallocated.
create function public.settle_gateway_payment(p_order_id text, p_environment text, p_outcome text, p_amount numeric, p_provider_status text, p_transaction_id text, p_payment_type text, p_paid_at timestamptz) returns text
language plpgsql security definer set search_path = '' as $$
declare v_tx public.gateway_transactions%rowtype; v_invoice public.invoices%rowtype; v_payment public.payments%rowtype; v_before public.payments%rowtype; v_allocate numeric;
begin
  if p_outcome is null or p_outcome not in ('PAID', 'PENDING', 'FAILED', 'REFUNDED') then raise exception 'Invalid gateway outcome.' using errcode = '22023'; end if;
  select i.* into v_invoice from public.invoices i join public.gateway_transactions g on g.invoice_id = i.id where g.order_id = p_order_id for update of i;
  if not found then return 'UNKNOWN_ORDER'; end if;
  select * into v_tx from public.gateway_transactions where order_id = p_order_id for update;
  if v_tx.environment is distinct from p_environment then raise exception 'Gateway environment mismatch.' using errcode = '22023'; end if;
  if v_tx.amount is distinct from p_amount then raise exception 'Gateway amount mismatch.' using errcode = '22023'; end if;

  if p_outcome = 'PAID' and v_tx.status in ('PENDING', 'FAILED') then
    insert into public.payments (workspace_id, client_id, amount, method, paid_at, reference, is_test, gateway_order_id)
    values (v_tx.workspace_id, v_invoice.client_id, v_tx.amount, 'GATEWAY', coalesce(p_paid_at, now()), p_order_id, v_tx.environment = 'SANDBOX', p_order_id)
    returning * into v_payment;
    v_allocate := case when v_invoice.status = 'ISSUED' then least(v_tx.amount, v_invoice.total - private.invoice_paid(v_invoice.id)) else 0 end;
    if v_allocate > 0 then
      insert into public.payment_allocations (payment_id, invoice_id, amount) values (v_payment.id, v_invoice.id, v_allocate);
    end if;
    perform private.audit_finance(v_tx.workspace_id, 'RECORD', 'payments', v_payment.id, null, to_jsonb(v_payment));
  elsif p_outcome = 'REFUNDED' and v_tx.status = 'PAID' then
    select * into v_before from public.payments where gateway_order_id = p_order_id for update;
    if v_before.status = 'VALID' then
      update public.payments set status = 'REVERSED', reversed_at = now(), reversal_reason = 'Dikembalikan lewat Midtrans (' || coalesce(p_provider_status, '-') || ')' where id = v_before.id returning * into v_payment;
      perform private.audit_finance(v_tx.workspace_id, 'REVERSE', 'payments', v_payment.id, to_jsonb(v_before), to_jsonb(v_payment));
    end if;
  elsif not (p_outcome in ('FAILED', 'PENDING') and v_tx.status in ('PENDING', 'FAILED')) then
    return v_tx.status;
  end if;

  update public.gateway_transactions set
    status = case when p_outcome = 'PENDING' then status else p_outcome end,
    provider_status = p_provider_status, provider_transaction_id = coalesce(p_transaction_id, provider_transaction_id),
    payment_type = coalesce(p_payment_type, payment_type), updated_at = now()
  where order_id = p_order_id returning * into v_tx;
  return v_tx.status;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'private.guard_finance_history()', 'private.guard_invoice_items()', 'private.invoice_paid(uuid)', 'private.require_owner_workspace()',
    'private.audit_finance(uuid,text,text,uuid,jsonb,jsonb)', 'private.assert_quotation_billing(uuid)',
    'public.save_invoice_draft(uuid,uuid,date,text,jsonb)', 'public.create_invoice_from_quotation(uuid,numeric,date)', 'public.issue_invoice(uuid)',
    'public.void_invoice(uuid,text)', 'public.record_invoice_payment(uuid,uuid,numeric,text,date,text)', 'public.reverse_payment(uuid,text)',
    'public.get_public_invoice(text)', 'public.begin_gateway_payment(text,text)', 'public.attach_gateway_page(text,text)',
    'public.settle_gateway_payment(text,text,text,numeric,text,text,text,timestamptz)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
  foreach f in array array[
    'public.save_invoice_draft(uuid,uuid,date,text,jsonb)', 'public.create_invoice_from_quotation(uuid,numeric,date)', 'public.issue_invoice(uuid)',
    'public.void_invoice(uuid,text)', 'public.record_invoice_payment(uuid,uuid,numeric,text,date,text)', 'public.reverse_payment(uuid,text)'
  ] loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  foreach f in array array[
    'public.get_public_invoice(text)', 'public.begin_gateway_payment(text,text)', 'public.attach_gateway_page(text,text)',
    'public.settle_gateway_payment(text,text,text,numeric,text,text,text,timestamptz)'
  ] loop
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
