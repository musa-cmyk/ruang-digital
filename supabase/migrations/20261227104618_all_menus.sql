-- RUANG DIGITAL — The remaining menus, the design sheet for client requests, and the owner's Telegram digest
-- OWNER asked on 27 December 2026 to make every unfinished menu work, and for a way to work out a client's request together with Claude.

-- ---------------------------------------------------------------------------
-- 1. Credit notes: they lower what an issued invoice still asks for. The invoice itself never changes.
-- ---------------------------------------------------------------------------
insert into public.number_sequences (workspace_id, sequence_key, prefix, next_value, padding)
select w.id, k.key, k.prefix, 1, 4 from public.workspaces w cross join (values ('CREDIT_NOTE', 'CN-'), ('CREDIT_NOTE_PRACTICE', 'UJI-CN-')) k(key, prefix)
on conflict do nothing;

create table public.credit_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  credit_number text not null,
  amount numeric(18,2) not null check (amount > 0 and amount = trunc(amount)),
  reason text not null check (char_length(trim(reason)) between 3 and 500),
  created_at timestamptz not null default now(),
  created_by uuid null references auth.users(id) on delete set null,
  constraint credit_notes_number unique (workspace_id, credit_number)
);
create index idx_credit_notes_invoice on public.credit_notes (invoice_id);
create index idx_credit_notes_created_by on public.credit_notes (created_by);
create trigger trg_credit_notes_guard before update or delete on public.credit_notes for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.guard_finance_history();

-- What was paid plus what was credited: everything that no longer has to be paid. The payment functions use this for the balance.
create or replace function private.invoice_paid(p_invoice_id uuid) returns numeric
language sql stable security invoker set search_path = '' as $$
  select coalesce((select sum(a.amount) from public.payment_allocations a join public.payments p on p.id = a.payment_id and p.status = 'VALID' where a.invoice_id = p_invoice_id), 0)
    + coalesce((select sum(n.amount) from public.credit_notes n where n.invoice_id = p_invoice_id), 0);
$$;

create or replace view public.invoice_overview with (security_invoker = true) as
select i.id, i.workspace_id, i.client_id, i.quotation_version_id, i.invoice_number, i.status, i.due_date, i.notes, i.total, i.public_token, i.issued_at, i.voided_at, i.void_reason, i.created_at, i.updated_at, i.created_by, c.name as client_name, c.phone as client_phone, s.paid, i.total - s.paid - s.credited as balance,
  case
    when i.status in ('DRAFT', 'VOID') then i.status
    when s.paid + s.credited >= i.total then 'PAID'
    when i.due_date < (now() at time zone 'Asia/Jakarta')::date then 'OVERDUE'
    when s.paid > 0 then 'PARTIALLY_PAID'
    else 'ISSUED'
  end as payment_status, i.is_practice, s.credited
from public.invoices i
join public.clients c on c.id = i.client_id
cross join lateral (
  select coalesce((select sum(a.amount) from public.payment_allocations a join public.payments p on p.id = a.payment_id and p.status = 'VALID' where a.invoice_id = i.id), 0) as paid,
    coalesce((select sum(n.amount) from public.credit_notes n where n.invoice_id = i.id), 0) as credited
) s;

create function public.issue_credit_note(p_invoice_id uuid, p_amount numeric, p_reason text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_invoice public.invoices%rowtype; v_note public.credit_notes%rowtype;
begin
  if char_length(trim(coalesce(p_reason, ''))) not between 3 and 500 then raise exception 'A reason is required.' using errcode = 'P0001'; end if;
  if p_amount is null or p_amount <= 0 or p_amount <> trunc(p_amount) then raise exception 'Payment must be a whole rupiah amount above zero.' using errcode = 'P0001'; end if;
  select * into v_invoice from public.invoices where id = p_invoice_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
  if v_invoice.status <> 'ISSUED' then raise exception 'Only issued invoices accept credit notes.' using errcode = 'P0001'; end if;
  if p_amount > v_invoice.total - private.invoice_paid(p_invoice_id) then raise exception 'Credit exceeds the invoice balance.' using errcode = 'P0001'; end if;
  insert into public.credit_notes (workspace_id, invoice_id, credit_number, amount, reason, created_by)
  values (v_workspace, p_invoice_id, private.allocate_document_number(v_workspace, case when v_invoice.is_practice then 'CREDIT_NOTE_PRACTICE' else 'CREDIT_NOTE' end), p_amount, trim(p_reason), (select auth.uid()))
  returning * into v_note;
  perform private.audit_finance(v_workspace, 'CREATE', 'credit_notes', v_note.id, null, to_jsonb(v_note));
  return v_note.credit_number;
end;
$$;

-- Unchanged except that credit notes have numbers too.
create or replace function private.release_document_numbers(p_workspace uuid, p_key text) returns void
language sql security definer set search_path = '' as $$
  update public.number_sequences s set updated_at = now(), next_value = least(s.next_value, 1 + coalesce((
    select max(substr(n.number, char_length(s.prefix) + 1)::bigint) from (
      select invoice_number as number from public.invoices where workspace_id = p_workspace
      union all select quotation_number from public.quotations where workspace_id = p_workspace
      union all select credit_number from public.credit_notes where workspace_id = p_workspace) n
    where left(n.number, char_length(s.prefix)) = s.prefix and substr(n.number, char_length(s.prefix) + 1) ~ '^[0-9]+$'), 0))
  where s.workspace_id = p_workspace and s.sequence_key = p_key;
$$;

-- Unchanged except that a removed practice invoice takes its credit notes along.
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
  delete from public.credit_notes where invoice_id = p_invoice_id;
  delete from public.invoice_items where invoice_id = p_invoice_id;
  delete from public.invoices where id = p_invoice_id;
  perform set_config('app.removing_document', 'off', true);
  perform private.release_document_numbers(v_workspace, case when v_invoice.is_practice then 'INVOICE_PRACTICE' else 'INVOICE' end);
  perform private.release_document_numbers(v_workspace, case when v_invoice.is_practice then 'CREDIT_NOTE_PRACTICE' else 'CREDIT_NOTE' end);
  perform private.audit_finance(v_workspace, 'DELETE', 'invoices', p_invoice_id, to_jsonb(v_invoice) || jsonb_build_object('items', v_items), null);
end;
$$;

-- Unchanged except that the mark stays once there is a credit note.
create or replace function private.set_invoice_practice(p_workspace uuid, p_id uuid, p_practice boolean) returns void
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
  if exists (select 1 from public.credit_notes where invoice_id = p_id) then raise exception 'Invoice with a credit note keeps its mark.' using errcode = 'P0001'; end if;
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

-- Unchanged except that a credit note alone does not stop an invoice from being cancelled.
create or replace function public.void_invoice(p_invoice_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_before public.invoices%rowtype; v_after public.invoices%rowtype;
begin
  if char_length(trim(coalesce(p_reason, ''))) not between 3 and 500 then raise exception 'A reason is required.' using errcode = 'P0001'; end if;
  select * into v_before from public.invoices where id = p_invoice_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
  if v_before.status = 'VOID' then return; end if;
  if exists (select 1 from public.payment_allocations a join public.payments p on p.id = a.payment_id and p.status = 'VALID' where a.invoice_id = p_invoice_id) then raise exception 'Invoice with a valid payment cannot be voided.' using errcode = 'P0001'; end if;
  update public.invoices set status = 'VOID', voided_at = now(), void_reason = trim(p_reason), updated_at = now() where id = p_invoice_id returning * into v_after;
  perform private.audit_finance(v_workspace, 'VOID', 'invoices', p_invoice_id, to_jsonb(v_before), to_jsonb(v_after));
end;
$$;

-- Unchanged except that payments and credit are told apart.
create or replace function public.get_public_invoice(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'invoice_number', i.invoice_number, 'status', i.status, 'issued_at', i.issued_at, 'due_date', i.due_date, 'notes', i.notes,
    'total', i.total, 'paid', private.invoice_paid(i.id) - n.credited, 'credited', n.credited, 'client_name', c.name,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('description', t.description, 'quantity', t.quantity, 'unit', t.unit, 'unit_price', t.unit_price, 'total', t.total) order by t.sort_order), '[]') from public.invoice_items t where t.invoice_id = i.id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email) from public.business_profiles b where b.workspace_id = i.workspace_id),
    'bank', (select jsonb_build_object('bank_name', a.bank_name, 'account_number', a.account_number, 'account_holder_name', a.account_holder_name) from public.bank_accounts a where a.workspace_id = i.workspace_id and a.status = 'ACTIVE' and a.is_default),
    'wallets', (select coalesce(jsonb_agg(jsonb_build_object('provider', w.provider, 'number', w.number, 'holder_name', w.holder_name) order by array_position(array['DANA', 'OVO', 'GOPAY'], w.provider)), '[]') from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider <> 'QRIS'),
    'qris', (select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider = 'QRIS'),
    'pending_orders', (select coalesce(jsonb_agg(p.order_id), '[]') from (select g.order_id from public.gateway_transactions g where g.invoice_id = i.id and g.status = 'PENDING' and g.redirect_url is not null and g.created_at > now() - interval '3 days' order by g.created_at desc limit 3) p)
  )
  from public.invoices i join public.clients c on c.id = i.client_id
  cross join lateral (select coalesce(sum(x.amount), 0) as credited from public.credit_notes x where x.invoice_id = i.id) n
  where i.public_token = p_token and i.status <> 'DRAFT';
$$;

alter table public.credit_notes enable row level security;
create policy owner_aal2_required on public.credit_notes as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy credit_notes_owner_select on public.credit_notes for select to authenticated using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.credit_notes from public, anon, authenticated, service_role;
grant select on table public.credit_notes to authenticated;

-- ---------------------------------------------------------------------------
-- 2. One table for the lists around a project: requests, products, contracts, maintenance, releases, incidents, handovers, documents.
-- ---------------------------------------------------------------------------
create table public.work_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  kind text not null check (kind in ('REQUEST', 'PRODUCT', 'CONTRACT', 'MAINTENANCE', 'DEPLOYMENT', 'INCIDENT', 'HANDOVER', 'DOCUMENT')),
  title text not null check (char_length(trim(title)) between 2 and 160),
  client_id uuid null references public.clients(id) on delete restrict,
  project_id uuid null references public.projects(id) on delete restrict,
  product_id uuid null references public.work_records(id) on delete set null,
  category text null check (char_length(category) <= 40),
  status text not null,
  amount numeric(18,2) null check (amount >= 0 and amount = trunc(amount)),
  start_date date null,
  end_date date null,
  link text null check (link ~ '^https://[^\s]+$' and char_length(link) <= 500),
  note text null check (char_length(note) <= 4000),
  checklist jsonb not null default '[]' check (jsonb_typeof(checklist) = 'array' and jsonb_array_length(checklist) <= 30 and char_length(checklist::text) <= 6000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null default auth.uid() references auth.users(id) on delete set null,
  constraint work_records_dates check (end_date is null or start_date is null or end_date >= start_date),
  constraint work_records_status check (case kind
    when 'REQUEST' then status in ('OPEN', 'DOING', 'WAITING', 'DONE', 'REJECTED')
    when 'PRODUCT' then status in ('ACTIVE', 'STOPPED')
    when 'CONTRACT' then status in ('DRAFT', 'ACTIVE', 'ENDED')
    when 'MAINTENANCE' then status in ('ACTIVE', 'STOPPED')
    when 'DEPLOYMENT' then status in ('OK', 'FAILED')
    when 'INCIDENT' then status in ('OPEN', 'DONE')
    when 'HANDOVER' then status in ('OPEN', 'DONE')
    when 'DOCUMENT' then status in ('ACTIVE')
    else false end)
);
create index idx_work_records_kind on public.work_records (workspace_id, kind);
create index idx_work_records_client on public.work_records (client_id) where client_id is not null;
create index idx_work_records_project on public.work_records (project_id) where project_id is not null;
create index idx_work_records_product on public.work_records (product_id) where product_id is not null;
create index idx_work_records_created_by on public.work_records (created_by);

-- ---------------------------------------------------------------------------
-- 3. Design sheets: what a client wants, in their words and in answers, and the outline agreed on with Claude.
-- ---------------------------------------------------------------------------
create table public.briefs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  number integer not null default 0,
  title text not null check (char_length(trim(title)) between 2 and 160),
  service text not null default 'lainnya' check (service in ('website', 'kasir', 'sekolah', 'template', 'lainnya')),
  status text not null default 'NEW' check (status in ('NEW', 'DISCUSS', 'READY', 'OFFERED', 'DROPPED')),
  inbound_request_id uuid null references public.inbound_requests(id) on delete set null,
  lead_id uuid null references public.leads(id) on delete set null,
  client_id uuid null references public.clients(id) on delete set null,
  answers jsonb not null default '{}' check (jsonb_typeof(answers) = 'object' and char_length(answers::text) <= 40000),
  outline text null check (char_length(outline) <= 30000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null default auth.uid() references auth.users(id) on delete set null,
  constraint briefs_number unique (workspace_id, number)
);
create unique index idx_briefs_inbound on public.briefs (inbound_request_id) where inbound_request_id is not null;
create index idx_briefs_lead on public.briefs (lead_id) where lead_id is not null;
create index idx_briefs_client on public.briefs (client_id) where client_id is not null;
create index idx_briefs_created_by on public.briefs (created_by);

create function private.number_brief() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then new.number := old.number; return new; end if;
  perform 1 from public.workspaces where id = new.workspace_id for update;
  select coalesce(max(b.number), 0) + 1 into new.number from public.briefs b where b.workspace_id = new.workspace_id;
  return new;
end;
$$;
create trigger trg_briefs_number before insert or update on public.briefs for each row execute function private.number_brief();

-- Times and history for both tables.
create function private.track_owner_record() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'DELETE' then new.updated_at := now(); end if;
  -- Ticking a box or writing an answer is not history; a new name or status is.
  if tg_op = 'UPDATE' and (new.title, new.status) is not distinct from (old.title, old.status) then return new; end if;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (coalesce(new.workspace_id, old.workspace_id), (select auth.uid()), case tg_op when 'INSERT' then 'CREATE' else tg_op end, tg_table_name, coalesce(new.id, old.id),
    case when tg_op = 'INSERT' then null else jsonb_strip_nulls(jsonb_build_object('title', old.title, 'status', old.status, 'kind', to_jsonb(old)->'kind')) end,
    case when tg_op = 'DELETE' then null else jsonb_strip_nulls(jsonb_build_object('title', new.title, 'status', new.status, 'kind', to_jsonb(new)->'kind')) end);
  return coalesce(new, old);
end;
$$;
create trigger trg_work_records_track before insert or update or delete on public.work_records for each row execute function private.track_owner_record();
create trigger trg_briefs_track before insert or update or delete on public.briefs for each row execute function private.track_owner_record();

alter table public.work_records enable row level security;
create policy owner_aal2_required on public.work_records as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy work_records_owner_all on public.work_records for all to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'))
  with check (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.work_records from public, anon, authenticated, service_role;
grant select, delete on table public.work_records to authenticated;
grant insert (workspace_id, kind, title, client_id, project_id, product_id, category, status, amount, start_date, end_date, link, note, checklist), update (title, client_id, project_id, product_id, category, status, amount, start_date, end_date, link, note, checklist) on public.work_records to authenticated;

alter table public.briefs enable row level security;
create policy owner_aal2_required on public.briefs as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy briefs_owner_all on public.briefs for all to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'))
  with check (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.briefs from public, anon, authenticated, service_role;
grant select, delete on table public.briefs to authenticated;
grant insert (workspace_id, title, service, status, inbound_request_id, lead_id, client_id, answers, outline), update (title, service, status, inbound_request_id, lead_id, client_id, answers, outline) on public.briefs to authenticated;

-- Unchanged except that a client named in one of the lists stays.
create or replace function public.delete_archived_record(p_kind text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_name text; v_archived boolean;
begin
  if p_kind = 'clients' then
    select name, status = 'ARCHIVED' into v_name, v_archived from public.clients where id = p_id and workspace_id = v_workspace for update;
  elsif p_kind = 'leads' then
    select title, archived_at is not null into v_name, v_archived from public.leads where id = p_id and workspace_id = v_workspace for update;
  elsif p_kind = 'inbound_requests' then
    select sender_name, status = 'ARCHIVED' into v_name, v_archived from public.inbound_requests where id = p_id and workspace_id = v_workspace for update;
  else
    raise exception 'Unknown kind.' using errcode = '22023';
  end if;
  if v_name is null then raise exception 'Record not found.' using errcode = 'P0001'; end if;
  if not v_archived then raise exception 'Archive the record first.' using errcode = 'P0001'; end if;
  if (p_kind = 'clients' and (exists (select 1 from public.quotations where client_id = p_id) or exists (select 1 from public.invoices where client_id = p_id)
      or exists (select 1 from public.payments where client_id = p_id) or exists (select 1 from public.projects where client_id = p_id)
      or exists (select 1 from public.work_records where client_id = p_id)))
    or (p_kind = 'leads' and exists (select 1 from public.quotations where lead_id = p_id))
    or (p_kind = 'inbound_requests' and exists (select 1 from public.leads where inbound_request_id = p_id)) then
    raise exception 'Record in use cannot be removed.' using errcode = 'P0001';
  end if;
  perform set_config('app.removing_document', 'on', true);
  if p_kind = 'clients' then
    update public.inbound_requests set status = 'ARCHIVED' where converted_client_id = p_id and converted_lead_id is null;
    delete from public.client_communications where client_id = p_id;
    delete from public.clients where id = p_id;
  elsif p_kind = 'leads' then
    update public.inbound_requests set status = 'ARCHIVED' where converted_lead_id = p_id and converted_client_id is null;
    delete from public.leads where id = p_id;
  else
    delete from public.inbound_requests where id = p_id;
  end if;
  perform set_config('app.removing_document', 'off', true);
  -- Only the name: someone who asked to be removed should not live on in the log.
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state)
  values (v_workspace, (select auth.uid()), 'DELETE', p_kind, p_id, jsonb_build_object('name', v_name));
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. What the owner should know today, for Telegram. Only the website's server may ask, and it can only send the answer to the owner.
-- ---------------------------------------------------------------------------
create function public.get_owner_digest() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_ws uuid; v_count integer; v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  select count(distinct workspace_id), min(workspace_id::text)::uuid into v_count, v_ws from public.user_profiles where role = 'OWNER' and status = 'ACTIVE';
  if v_count <> 1 then return null; end if;
  return jsonb_build_object(
    'today', v_today,
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('name', sender_name, 'company', company_name, 'days', v_today - (created_at at time zone 'Asia/Jakarta')::date) order by created_at), '[]') from public.inbound_requests where workspace_id = v_ws and status = 'NEW'),
    'invoices', (select coalesce(jsonb_agg(jsonb_build_object('number', i.invoice_number, 'client', c.name, 'due', i.due_date, 'balance', i.total - private.invoice_paid(i.id)) order by i.due_date), '[]')
      from public.invoices i join public.clients c on c.id = i.client_id where i.workspace_id = v_ws and i.status = 'ISSUED' and not i.is_practice and i.total > private.invoice_paid(i.id)),
    'drafts', (select count(*) from public.quotations q where q.workspace_id = v_ws and not q.is_practice and (select v.status from public.quotation_versions v where v.quotation_id = q.id order by v.version_number desc limit 1) = 'DRAFT'),
    'briefs', (select coalesce(jsonb_agg(jsonb_build_object('number', number, 'title', title, 'status', status) order by number), '[]') from public.briefs where workspace_id = v_ws and status in ('NEW', 'DISCUSS', 'READY')),
    'projects', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'status', status, 'deadline', deadline) order by deadline nulls last), '[]') from public.projects where workspace_id = v_ws and status not in ('COMPLETED', 'CANCELLED')),
    'tasks', (select coalesce(jsonb_agg(jsonb_build_object('title', t.title, 'due', t.due_date) order by t.due_date), '[]') from public.tasks t join public.projects p on p.id = t.project_id
      where p.workspace_id = v_ws and p.status not in ('COMPLETED', 'CANCELLED', 'ON_HOLD') and t.status in ('TODO', 'IN_PROGRESS', 'BLOCKED') and t.due_date <= v_today),
    'records', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'title', title, 'date', end_date) order by end_date nulls first), '[]') from public.work_records where workspace_id = v_ws and (
      (kind = 'INCIDENT' and status = 'OPEN') or (kind = 'MAINTENANCE' and status = 'ACTIVE' and end_date <= v_today + 7) or (kind in ('CONTRACT', 'PRODUCT') and status = 'ACTIVE' and end_date <= v_today + 30)
      or (kind = 'REQUEST' and status in ('OPEN', 'DOING') and end_date <= v_today + 3))),
    'reviews', (select count(*) from public.testimonials where workspace_id = v_ws and source <> 'OWNER' and submitted_at is not null and published_at is null and submitted_at > now() - interval '14 days'),
    'visitors', coalesce((select visitors from public.site_visits where workspace_id = v_ws and path = '*' and day = v_today - 1), 0),
    'received', (select coalesce(sum(amount), 0) from public.payments where workspace_id = v_ws and status = 'VALID' and not is_test and (paid_at at time zone 'Asia/Jakarta')::date >= date_trunc('month', v_today)::date)
  );
end;
$$;

revoke all on function private.number_brief(), private.track_owner_record(), public.issue_credit_note(uuid, numeric, text), public.get_owner_digest() from public, anon, authenticated, service_role;
grant execute on function public.issue_credit_note(uuid, numeric, text) to authenticated;
grant execute on function public.get_owner_digest() to service_role;
