-- RUANG DIGITAL — Emails to clients, the receipt that starts a project, and the invoice that ends it (OWNER, 30 December 2026)
-- The control app decides what is due, the site's server sends it. The Gmail app password never leaves the closed part of the database,
-- except to that server.

-- ---------------------------------------------------------------------------
-- 1. A buyer leaves an email; the phone number is optional
-- ---------------------------------------------------------------------------
alter table public.purchases alter column buyer_phone drop not null;
alter table public.purchases add column buyer_email text null check (char_length(buyer_email) <= 200 and buyer_email ~ '^[^@[:space:]<>]+@[^@[:space:]<>]+[.][^@[:space:]<>]+$');
alter table public.purchases add constraint purchases_reachable check (buyer_phone is not null or buyer_email is not null);

drop function public.start_purchase(uuid, text, text, text, text[], boolean, integer, text, jsonb);
create function public.start_purchase(p_submission uuid, p_name text, p_phone text, p_title text, p_codes text[], p_all boolean, p_price integer, p_ip_hash text, p_items jsonb default null, p_email text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.purchases; v_workspace uuid; v_count integer; v_cut integer; v_try integer := 0; v_top integer;
begin
  if p_submission is null or coalesce(trim(p_ip_hash), '') = '' or coalesce(p_price, 0) < 1000 then raise exception 'Invalid purchase.' using errcode = '22023'; end if;
  if nullif(p_phone, '') is null and nullif(trim(p_email), '') is null then raise exception 'An email or a phone number is needed.' using errcode = '22023'; end if;
  if p_items is not null and (select coalesce(sum((t->>'quantity')::numeric * (t->>'unit_price')::numeric), 0) from jsonb_array_elements(p_items) t) <> p_price then raise exception 'The lines do not add up.' using errcode = '22023'; end if;
  select count(distinct workspace_id), min(workspace_id::text)::uuid into v_count, v_workspace from public.user_profiles where role = 'OWNER' and status = 'ACTIVE';
  if v_count <> 1 then raise exception 'Workspace is not ready.' using errcode = '55000'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('purchases:' || v_workspace::text, 0));
  select * into v from public.purchases where submission_id = p_submission;
  if v.id is not null then return jsonb_build_object('status', 'OK', 'token', v.token, 'number', v.number, 'is_new', false); end if;
  if (select count(*) filter (where ip_hash = p_ip_hash) >= 10 or count(*) >= 300 from public.purchases where workspace_id = v_workspace and created_at > now() - interval '1 day') then
    return jsonb_build_object('status', 'RATE_LIMITED');
  end if;
  -- Names and numbers of people who never paid are not kept.
  delete from public.purchases where status in ('WAITING', 'CANCELLED') and created_at < now() - interval '30 days';
  v_top := least(199, p_price / 50);
  loop
    v_cut := 1 + floor(random() * v_top)::integer; v_try := v_try + 1;
    exit when v_try > 60 or not exists (select 1 from public.purchases o where o.workspace_id = v_workspace and o.status in ('WAITING', 'CLAIMED') and o.amount = p_price - v_cut and o.created_at > now() - interval '30 days');
  end loop;
  insert into public.purchases (workspace_id, number, submission_id, buyer_name, buyer_phone, title, codes, all_templates, price, cut, ip_hash, items, buyer_email)
  values (v_workspace, (select coalesce(max(number), 0) + 1 from public.purchases where workspace_id = v_workspace), p_submission, trim(p_name), nullif(p_phone, ''), trim(p_title),
    array(select distinct c from unnest(coalesce(p_codes, '{}')) c order by c), coalesce(p_all, false), p_price, v_cut, p_ip_hash, p_items, lower(nullif(trim(p_email), ''))) returning * into v;
  return jsonb_build_object('status', 'OK', 'token', v.token, 'number', v.number, 'is_new', true);
end;
$$;

create or replace function public.confirm_purchase(p_id uuid, p_method text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.purchases; v_workspace uuid := private.require_owner_workspace(); v_client uuid; v_invoice uuid; v_key text; v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if p_method is null or p_method not in ('QRIS', 'DANA', 'OVO', 'GOPAY', 'BANK') then raise exception 'Invalid method.' using errcode = '22023'; end if;
  select * into v from public.purchases where id = p_id and workspace_id = v_workspace for update;
  if v.id is null then return jsonb_build_object('status', 'UNKNOWN'); end if;
  if v.status = 'PAID' then return jsonb_build_object('status', 'ALREADY'); end if;
  if v.status = 'CANCELLED' then return jsonb_build_object('status', 'CANCELLED'); end if;
  -- The same address, or the same number and name: the same client. Anything else becomes a client of its own.
  select c.id into v_client from public.clients c where c.workspace_id = v_workspace and c.status = 'ACTIVE' and lower(trim(c.name)) = lower(v.buyer_name)
    and (lower(c.email) = v.buyer_email or c.phone = v.buyer_phone) order by (lower(c.email) = v.buyer_email) desc nulls last, c.created_at limit 1;
  if v_client is null then
    insert into public.clients (workspace_id, name, type, phone, email, created_by, updated_by) values (v_workspace, v.buyer_name, 'INDIVIDUAL', v.buyer_phone, v.buyer_email, (select auth.uid()), (select auth.uid())) returning id into v_client;
  else
    update public.clients set email = coalesce(email, v.buyer_email), phone = coalesce(phone, v.buyer_phone) where id = v_client and ((email is null and v.buyer_email is not null) or (phone is null and v.buyer_phone is not null));
  end if;
  v_invoice := public.save_invoice_draft(null, v_client, v_today, null, coalesce(v.items, jsonb_build_array(jsonb_build_object('description', v.title, 'quantity', 1, 'unit', 'paket', 'unit_price', v.price))));
  update public.invoices set discount = v.cut, total = v.amount where id = v_invoice;
  perform public.issue_invoice(v_invoice);
  perform public.record_invoice_payment(v.id, v_invoice, v.amount, case when p_method = 'BANK' then 'BANK_TRANSFER' else 'E_WALLET' end, v_today, 'Pembelian nomor ' || v.number || case when p_method = 'BANK' then '' else ', ' || p_method end);
  -- Price 0: the money is already written down with the invoice.
  v_key := public.create_box_key(v.buyer_name, v.codes, v.all_templates, 0);
  update public.purchases set status = 'PAID', method = p_method, paid_at = now(), invoice_id = v_invoice, key_id = (select k.id from public.box_keys k where k.token = v_key) where id = v.id;
  return jsonb_build_object('status', 'OK');
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Every project has a number, and one receipt once the down payment is in
-- ---------------------------------------------------------------------------
insert into public.number_sequences (workspace_id, sequence_key, prefix, next_value, padding)
select w.id, s.key, s.prefix, 1, 4 from public.workspaces w cross join (values ('PROJECT', 'PRJ-'), ('RECEIPT', 'TT-'), ('RECEIPT_PRACTICE', 'UJI-TT-')) s(key, prefix)
on conflict (workspace_id, sequence_key) do nothing;

alter table public.projects add column project_number text null;
do $$
declare p record;
begin
  for p in select id, workspace_id from public.projects order by created_at loop
    update public.projects set project_number = private.allocate_document_number(p.workspace_id, 'PROJECT') where id = p.id;
  end loop;
end;
$$;
alter table public.projects alter column project_number set not null;
create unique index projects_number on public.projects (workspace_id, project_number);
create function private.number_project() returns trigger
language plpgsql security definer set search_path = '' as $$
begin new.project_number := private.allocate_document_number(new.workspace_id, 'PROJECT'); return new; end;
$$;
create trigger trg_projects_number before insert on public.projects for each row execute function private.number_project();

create or replace view public.project_overview with (security_invoker = true) as
select p.id, p.workspace_id, p.client_id, p.quotation_version_id, p.name, p.description, p.status, p.status_note, p.status_changed_at, p.start_date, p.deadline, p.created_at, p.updated_at, p.created_by,
  c.name as client_name, coalesce(m.progress, 0) as progress, coalesce(t.open_tasks, 0) as open_tasks, coalesce(t.total_tasks, 0) as total_tasks,
  coalesce(p.status not in ('COMPLETED', 'CANCELLED') and p.deadline < (now() at time zone 'Asia/Jakarta')::date, false) as is_overdue, p.project_number, c.email as client_email
from public.projects p
join public.clients c on c.id = p.client_id
left join lateral (
  select floor(100 * sum(s.weight * s.done) / sum(s.weight))::int as progress from (
    select ms.weight, case when count(k.id) > 0 then count(k.id) filter (where k.status = 'DONE')::numeric / count(k.id) else ms.is_done::int end as done
    from public.milestones ms left join public.tasks k on k.milestone_id = ms.id and k.status <> 'CANCELLED'
    where ms.project_id = p.id group by ms.id
  ) s
) m on true
left join lateral (
  select count(*) filter (where k.status in ('TODO', 'IN_PROGRESS', 'BLOCKED'))::int as open_tasks, count(*) filter (where k.status <> 'CANCELLED')::int as total_tasks
  from public.tasks k where k.project_id = p.id
) t on true;

create table public.project_receipts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  project_id uuid not null unique references public.projects(id) on delete cascade,
  receipt_number text not null,
  is_practice boolean not null default false,
  sheet jsonb not null,
  issued_at timestamptz not null default now(),
  constraint project_receipts_number unique (workspace_id, receipt_number)
);
comment on column public.project_receipts.sheet is 'The receipt as it was that day. A new deadline or name later does not change what the client was given.';

-- What was agreed, and every rupiah that came in for it.
create function private.agreed_sheet(p_quotation uuid, p_version uuid, p_practice boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('total', v.total, 'discount', v.discount, 'tax', v.tax, 'revision_terms', nullif(trim(v.revision_terms), ''),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('description', t.description, 'quantity', t.quantity, 'unit', t.unit, 'unit_price', t.unit_price, 'total', t.total) order by t.sort_order), '[]') from public.quotation_items t where t.quotation_version_id = v.id),
    'paid', coalesce(m.paid, 0), 'payments', coalesce(m.payments, '[]'),
    'project', (select jsonb_build_object('id', j.id, 'number', j.project_number, 'name', j.name, 'start', coalesce(j.start_date, (now() at time zone 'Asia/Jakarta')::date), 'deadline', j.deadline, 'token', j.tracking_token)
      from public.projects j join public.quotation_versions jv on jv.id = j.quotation_version_id where jv.quotation_id = p_quotation and j.status <> 'CANCELLED' order by j.created_at limit 1))
  from public.quotation_versions v
  left join lateral (
    select sum(a.amount) as paid, jsonb_agg(jsonb_build_object('paid_at', p.paid_at, 'amount', a.amount, 'way', p.method) order by p.paid_at, p.created_at) as payments
    from public.payment_allocations a join public.payments p on p.id = a.payment_id and p.status = 'VALID' join public.invoices i on i.id = a.invoice_id and i.status = 'ISSUED' and i.is_practice = p_practice
    join public.quotation_versions iv on iv.id = i.quotation_version_id where iv.quotation_id = p_quotation
  ) m on true
  where v.id = p_version;
$$;

-- The last invoice of a project shows the whole price, minus what was already paid. Null for every other invoice.
create function private.invoice_sheet(p_invoice uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare v public.invoices; v_quotation uuid; v_total numeric; v_before numeric; v_open numeric; v_count integer;
begin
  select * into v from public.invoices where id = p_invoice;
  if v.quotation_version_id is null or v.status = 'VOID' then return null; end if;
  select q.quotation_id, q.total into v_quotation, v_total from public.quotation_versions q where q.id = v.quotation_version_id;
  select count(*), coalesce(sum(i.total), 0), coalesce(sum(i.total - private.invoice_paid(i.id)), 0) into v_count, v_before, v_open
  from public.invoices i join public.quotation_versions iv on iv.id = i.quotation_version_id
  where iv.quotation_id = v_quotation and i.id <> v.id and i.status = 'ISSUED' and i.is_practice = v.is_practice and i.created_at <= v.created_at
    and not exists (select 1 from public.credit_notes n where n.invoice_id = i.id);
  if v_count = 0 or v_open <> 0 or v_before + v.total <> v_total then return null; end if;
  return private.agreed_sheet(v_quotation, v.quotation_version_id, v.is_practice);
end;
$$;
create function public.get_invoice_sheet(p_invoice_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin
  if not exists (select 1 from public.invoices where id = p_invoice_id and workspace_id = v_workspace) then return null; end if;
  return private.invoice_sheet(p_invoice_id);
end;
$$;

create or replace function public.get_public_invoice(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'invoice_number', i.invoice_number, 'status', i.status, 'issued_at', i.issued_at, 'due_date', i.due_date, 'notes', i.notes,
    'total', i.total, 'discount', i.discount, 'paid', private.invoice_paid(i.id) - n.credited, 'credited', n.credited, 'client_name', c.name, 'client_phone', c.phone, 'client_email', c.email, 'client_address', c.address,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('description', t.description, 'quantity', t.quantity, 'unit', t.unit, 'unit_price', t.unit_price, 'total', t.total) order by t.sort_order), '[]') from public.invoice_items t where t.invoice_id = i.id),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('paid_at', p.paid_at, 'amount', a.amount, 'way', coalesce((select u.method from public.purchases u where u.invoice_id = i.id), p.method)) order by p.paid_at), '[]') from public.payment_allocations a join public.payments p on p.id = a.payment_id and p.status = 'VALID' where a.invoice_id = i.id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email, 'tax_id', b.tax_id) from public.business_profiles b where b.workspace_id = i.workspace_id),
    'bank', (select jsonb_build_object('bank_name', a.bank_name, 'account_number', a.account_number, 'account_holder_name', a.account_holder_name) from public.bank_accounts a where a.workspace_id = i.workspace_id and a.status = 'ACTIVE' and a.is_default),
    'wallets', (select coalesce(jsonb_agg(jsonb_build_object('provider', w.provider, 'number', w.number, 'holder_name', w.holder_name) order by array_position(array['DANA', 'OVO', 'GOPAY'], w.provider)), '[]') from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider <> 'QRIS'),
    'qris', (select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider = 'QRIS'),
    'project_sheet', private.invoice_sheet(i.id),
    'pending_orders', (select coalesce(jsonb_agg(p.order_id), '[]') from (select g.order_id from public.gateway_transactions g where g.invoice_id = i.id and g.status = 'PENDING' and g.redirect_url is not null and g.created_at > now() - interval '3 days' order by g.created_at desc limit 3) p)
  )
  from public.invoices i join public.clients c on c.id = i.client_id
  cross join lateral (select coalesce(sum(x.amount), 0) as credited from public.credit_notes x where x.invoice_id = i.id) n
  where i.public_token = p_token and i.status <> 'DRAFT';
$$;

-- ---------------------------------------------------------------------------
-- 3. The mailbox that sends, and every email that went out
-- ---------------------------------------------------------------------------
create table private.mail_accounts (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  address text not null check (char_length(address) <= 200 and address ~ '^[^@[:space:]<>]+@[^@[:space:]<>]+[.][^@[:space:]<>]+$'),
  secret text not null check (secret ~ '^[a-z]{16}$'),
  since timestamptz not null default now()
);
alter table private.mail_accounts enable row level security;
revoke all on table private.mail_accounts from public, anon, authenticated, service_role;

create table public.client_mails (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  kind text not null check (kind in ('ORDER', 'RECEIPT', 'BILL', 'PAID', 'PURCHASE', 'TEST')),
  ref_id uuid not null,
  to_email text not null check (char_length(to_email) <= 200),
  status text not null default 'PENDING' check (status in ('PENDING', 'SENT', 'FAILED')),
  problem text null check (problem in ('LOGIN', 'ADDRESS', 'LIMIT', 'CONNECTION', 'CONTENT')),
  taken_at timestamptz null,
  sent_at timestamptz null,
  created_at timestamptz not null default now(),
  constraint client_mails_once unique (kind, ref_id)
);
create index client_mails_recent on public.client_mails (workspace_id, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['project_receipts', 'client_mails'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy owner_aal2_required on public.%I as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()))', t);
    execute format('create policy %I on public.%I for select to authenticated using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = ''OWNER'' and up.status = ''ACTIVE''))', t || '_owner', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select on table public.%I to authenticated', t);
  end loop;
end;
$$;

-- The password goes in and is never shown again.
create function public.save_mail_account(p_address text, p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin
  insert into private.mail_accounts (workspace_id, address, secret) values (v_workspace, lower(trim(p_address)), lower(regexp_replace(p_secret, '[[:space:]]', '', 'g')))
  on conflict (workspace_id) do update set address = excluded.address, secret = excluded.secret;
end;
$$;
create function public.get_mail_account() returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin return (select a.address from private.mail_accounts a where a.workspace_id = v_workspace); end;
$$;
create function public.remove_mail_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin delete from private.mail_accounts where workspace_id = v_workspace; end;
$$;

-- Who gets this email. Null when it is not there, not ready or has no address.
create function private.mail_to(p_workspace uuid, p_kind text, p_ref uuid) returns text
language sql stable set search_path = '' as $$
  select case p_kind
    when 'ORDER' then (select nullif(trim(r.sender_email), '') from public.inbound_requests r where r.id = p_ref and r.workspace_id = p_workspace and exists (select 1 from public.briefs b where b.inbound_request_id = r.id))
    when 'RECEIPT' then (select nullif(trim(c.email), '') from public.project_receipts t join public.projects j on j.id = t.project_id join public.clients c on c.id = j.client_id where t.id = p_ref and t.workspace_id = p_workspace)
    when 'BILL' then (select nullif(trim(o.client_email), '') from public.invoice_overview o where o.id = p_ref and o.workspace_id = p_workspace and o.status = 'ISSUED' and o.balance > 0 and private.invoice_sheet(o.id)->'project' <> 'null')
    when 'PAID' then (select nullif(trim(o.client_email), '') from public.invoice_overview o where o.id = p_ref and o.workspace_id = p_workspace and o.status = 'ISSUED' and o.balance <= 0 and private.invoice_sheet(o.id)->'project' <> 'null')
    when 'PURCHASE' then (select u.buyer_email from public.purchases u where u.id = p_ref and u.workspace_id = p_workspace and u.status = 'PAID')
  end;
$$;

-- Makes the receipts that are due and lines up the emails that are due. Safe to call after anything, any number of times.
create function public.due_client_mails() returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_since timestamptz; p record; v_sheet jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mails:' || v_workspace::text, 0));
  -- The address written in the order form belongs to the client who was made from it.
  update public.clients c set email = lower(trim(r.sender_email)) from public.projects j join public.inbound_requests r on r.id = j.inbound_request_id
  where c.id = j.client_id and c.workspace_id = v_workspace and nullif(trim(c.email), '') is null and nullif(trim(r.sender_email), '') is not null;
  for p in select j.id, v.id as version_id, v.quotation_id, q.is_practice from public.projects j join public.quotation_versions v on v.id = j.quotation_version_id join public.quotations q on q.id = v.quotation_id
    where j.workspace_id = v_workspace and j.status not in ('COMPLETED', 'CANCELLED') and not exists (select 1 from public.project_receipts t where t.project_id = j.id and not t.is_practice)
  loop
    -- Practice invoices of a real quotation give a practice receipt.
    select s into v_sheet from (values (p.is_practice, 1), (true, 2)) m(practice, place) cross join lateral (select private.agreed_sheet(p.quotation_id, p.version_id, m.practice) || jsonb_build_object('practice', m.practice) as s) x
    where (s->>'paid')::numeric > 0 order by m.place limit 1;
    continue when not found or ((v_sheet->>'practice')::boolean and exists (select 1 from public.project_receipts t where t.project_id = p.id));
    delete from public.project_receipts where project_id = p.id;
    insert into public.project_receipts (workspace_id, project_id, receipt_number, is_practice, sheet)
    values (v_workspace, p.id, private.allocate_document_number(v_workspace, case when (v_sheet->>'practice')::boolean then 'RECEIPT_PRACTICE' else 'RECEIPT' end), (v_sheet->>'practice')::boolean, v_sheet);
  end loop;

  select a.since into v_since from private.mail_accounts a where a.workspace_id = v_workspace;
  if v_since is null then return '{}'; end if;
  insert into public.client_mails (workspace_id, kind, ref_id, to_email)
  select v_workspace, d.kind, d.ref_id, private.mail_to(v_workspace, d.kind, d.ref_id) from (
    select 'RECEIPT' as kind, t.id as ref_id from public.project_receipts t where t.workspace_id = v_workspace and t.issued_at >= v_since
    union all select 'BILL', i.id from public.invoices i where i.workspace_id = v_workspace and i.status = 'ISSUED' and i.quotation_version_id is not null and i.issued_at >= v_since
    union all select 'PAID', i.id from public.invoices i where i.workspace_id = v_workspace and i.status = 'ISSUED' and i.quotation_version_id is not null
      and exists (select 1 from public.payment_allocations a join public.payments y on y.id = a.payment_id and y.status = 'VALID' where a.invoice_id = i.id and y.created_at >= v_since)
    union all select 'PURCHASE', u.id from public.purchases u where u.workspace_id = v_workspace and u.status = 'PAID' and u.paid_at >= v_since
  ) d where not exists (select 1 from public.client_mails m where m.kind = d.kind and m.ref_id = d.ref_id) and private.mail_to(v_workspace, d.kind, d.ref_id) is not null
  on conflict (kind, ref_id) do nothing;
  return (select coalesce(array_agg(m.id order by m.created_at), '{}') from public.client_mails m where m.workspace_id = v_workspace and m.status = 'PENDING' and m.created_at > now() - interval '2 days');
end;
$$;

-- The OWNER presses "send": the first time, or again after a mistake in the address.
create function public.line_up_client_mail(p_kind text, p_ref uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_to text; v_id uuid;
begin
  if not exists (select 1 from private.mail_accounts a where a.workspace_id = v_workspace) then return jsonb_build_object('status', 'NO_ACCOUNT'); end if;
  if p_kind = 'TEST' then select a.address, gen_random_uuid() into v_to, p_ref from private.mail_accounts a where a.workspace_id = v_workspace; else v_to := private.mail_to(v_workspace, p_kind, p_ref); end if;
  if v_to is null then return jsonb_build_object('status', 'NO_ADDRESS'); end if;
  insert into public.client_mails (workspace_id, kind, ref_id, to_email) values (v_workspace, p_kind, p_ref, v_to)
  on conflict (kind, ref_id) do update set to_email = excluded.to_email, status = 'PENDING', problem = null, taken_at = null returning id into v_id;
  return jsonb_build_object('status', 'READY', 'id', v_id);
end;
$$;

-- For the site's server only -------------------------------------------------
create function public.line_up_order_mail(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v public.inbound_requests; v_to text; v_id uuid;
begin
  select * into v from public.inbound_requests where tracking_token = p_token;
  if v.id is null or not exists (select 1 from private.mail_accounts a where a.workspace_id = v.workspace_id) then return null; end if;
  v_to := private.mail_to(v.workspace_id, 'ORDER', v.id);
  if v_to is null then return null; end if;
  insert into public.client_mails (workspace_id, kind, ref_id, to_email) values (v.workspace_id, 'ORDER', v.id, v_to) on conflict (kind, ref_id) do nothing returning id into v_id;
  return v_id;
end;
$$;

-- Everything needed to write and send one waiting email. A second server asking at the same time gets nothing.
create function public.take_client_mail(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.client_mails; v_data jsonb;
begin
  select * into m from public.client_mails where id = p_id for update;
  if m.id is null or m.status <> 'PENDING' or m.taken_at > now() - interval '2 minutes' then return null; end if;
  update public.client_mails set taken_at = now() where id = m.id;
  v_data := case m.kind
    when 'ORDER' then (select jsonb_build_object('client', r.sender_name, 'about', b.title, 'number', b.number, 'at', r.created_at, 'token', r.tracking_token) from public.inbound_requests r join public.briefs b on b.inbound_request_id = r.id where r.id = m.ref_id order by b.created_at limit 1)
    when 'RECEIPT' then (select jsonb_build_object('number', t.receipt_number, 'practice', t.is_practice, 'issued_at', t.issued_at, 'sheet', t.sheet, 'client', jsonb_build_object('name', c.name, 'phone', c.phone, 'email', c.email, 'address', c.address))
      from public.project_receipts t join public.projects j on j.id = t.project_id join public.clients c on c.id = j.client_id where t.id = m.ref_id)
    when 'PURCHASE' then (select jsonb_build_object('client', u.buyer_name, 'title', u.title, 'token', u.token, 'amount', u.amount, 'way', u.method, 'invoice_token', i.public_token) from public.purchases u left join public.invoices i on i.id = u.invoice_id and i.status = 'ISSUED' where u.id = m.ref_id)
    when 'TEST' then '{}'::jsonb
    else (select jsonb_build_object('invoice_token', i.public_token) from public.invoices i where i.id = m.ref_id) end;
  return jsonb_build_object('kind', m.kind, 'to', m.to_email, 'data', v_data,
    'account', (select jsonb_build_object('address', a.address, 'secret', a.secret) from private.mail_accounts a where a.workspace_id = m.workspace_id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email, 'tax_id', b.tax_id) from public.business_profiles b where b.workspace_id = m.workspace_id));
end;
$$;
create function public.finish_client_mail(p_id uuid, p_problem text) returns void
language sql security definer set search_path = '' as $$
  update public.client_mails set status = case when p_problem is null then 'SENT' else 'FAILED' end, problem = p_problem, sent_at = case when p_problem is null then now() else sent_at end, taken_at = null where id = p_id and status = 'PENDING';
$$;

revoke all on function public.start_purchase(uuid, text, text, text, text[], boolean, integer, text, jsonb, text), private.number_project(), private.agreed_sheet(uuid, uuid, boolean), private.invoice_sheet(uuid), private.mail_to(uuid, text, uuid),
  public.get_invoice_sheet(uuid), public.save_mail_account(text, text), public.get_mail_account(), public.remove_mail_account(), public.due_client_mails(), public.line_up_client_mail(text, uuid),
  public.line_up_order_mail(text), public.take_client_mail(uuid), public.finish_client_mail(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.start_purchase(uuid, text, text, text, text[], boolean, integer, text, jsonb, text), public.line_up_order_mail(text), public.take_client_mail(uuid), public.finish_client_mail(uuid, text) to service_role;
grant execute on function public.get_invoice_sheet(uuid), public.save_mail_account(text, text), public.get_mail_account(), public.remove_mail_account(), public.due_client_mails(), public.line_up_client_mail(text, uuid) to authenticated;
