-- RUANG DIGITAL — A complete invoice (OWNER, 30 December 2026)
-- What was bought at its own price, the discount on a line of its own, who bought it, and how it was paid.

alter table public.invoices add column discount numeric(18,2) not null default 0 check (discount >= 0 and discount = trunc(discount));
comment on column public.invoices.discount is 'Already taken off total. Only a purchase on the site has one: the unique code.';
create function private.guard_invoice_discount() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status <> 'DRAFT' and new.discount is distinct from old.discount then raise exception 'Issued invoices are immutable.' using errcode = 'P0001'; end if;
  return new;
end;
$$;
create trigger trg_invoices_discount before update of discount on public.invoices for each row execute function private.guard_invoice_discount();

create or replace view public.invoice_overview with (security_invoker = true) as
select i.id, i.workspace_id, i.client_id, i.quotation_version_id, i.invoice_number, i.status, i.due_date, i.notes, i.total, i.public_token, i.issued_at, i.voided_at, i.void_reason, i.created_at, i.updated_at, i.created_by, c.name as client_name, c.phone as client_phone, s.paid, i.total - s.paid - s.credited as balance,
  case
    when i.status in ('DRAFT', 'VOID') then i.status
    when s.paid + s.credited >= i.total then 'PAID'
    when i.due_date < (now() at time zone 'Asia/Jakarta')::date then 'OVERDUE'
    when s.paid > 0 then 'PARTIALLY_PAID'
    else 'ISSUED'
  end as payment_status, i.is_practice, s.credited, i.discount, c.email as client_email, c.address as client_address
from public.invoices i
join public.clients c on c.id = i.client_id
cross join lateral (
  select coalesce((select sum(a.amount) from public.payment_allocations a join public.payments p on p.id = a.payment_id and p.status = 'VALID' where a.invoice_id = i.id), 0) as paid,
    coalesce((select sum(n.amount) from public.credit_notes n where n.invoice_id = i.id), 0) as credited
) s;

-- Unchanged except for the discount, how to reach the client, and the payments.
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
    'pending_orders', (select coalesce(jsonb_agg(p.order_id), '[]') from (select g.order_id from public.gateway_transactions g where g.invoice_id = i.id and g.status = 'PENDING' and g.redirect_url is not null and g.created_at > now() - interval '3 days' order by g.created_at desc limit 3) p)
  )
  from public.invoices i join public.clients c on c.id = i.client_id
  cross join lateral (select coalesce(sum(x.amount), 0) as credited from public.credit_notes x where x.invoice_id = i.id) n
  where i.public_token = p_token and i.status <> 'DRAFT';
$$;

alter table public.purchases add column items jsonb null check (items is null or (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 100));
comment on column public.purchases.items is 'Lines for the invoice at their full price. Empty for purchases made before 30 December 2026.';

drop function public.start_purchase(uuid, text, text, text, text[], boolean, integer, text);
create function public.start_purchase(p_submission uuid, p_name text, p_phone text, p_title text, p_codes text[], p_all boolean, p_price integer, p_ip_hash text, p_items jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.purchases; v_workspace uuid; v_count integer; v_cut integer; v_try integer := 0; v_top integer;
begin
  if p_submission is null or coalesce(trim(p_ip_hash), '') = '' or coalesce(p_price, 0) < 1000 then raise exception 'Invalid purchase.' using errcode = '22023'; end if;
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
  insert into public.purchases (workspace_id, number, submission_id, buyer_name, buyer_phone, title, codes, all_templates, price, cut, ip_hash, items)
  values (v_workspace, (select coalesce(max(number), 0) + 1 from public.purchases where workspace_id = v_workspace), p_submission, trim(p_name), p_phone, trim(p_title),
    array(select distinct c from unnest(coalesce(p_codes, '{}')) c order by c), coalesce(p_all, false), p_price, v_cut, p_ip_hash, p_items) returning * into v;
  return jsonb_build_object('status', 'OK', 'token', v.token, 'number', v.number, 'is_new', true);
end;
$$;

-- Unchanged except for the invoice: full prices, with the unique code as a discount.
create or replace function public.confirm_purchase(p_id uuid, p_method text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.purchases; v_workspace uuid := private.require_owner_workspace(); v_client uuid; v_invoice uuid; v_key text; v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if p_method is null or p_method not in ('QRIS', 'DANA', 'OVO', 'GOPAY', 'BANK') then raise exception 'Invalid method.' using errcode = '22023'; end if;
  select * into v from public.purchases where id = p_id and workspace_id = v_workspace for update;
  if v.id is null then return jsonb_build_object('status', 'UNKNOWN'); end if;
  if v.status = 'PAID' then return jsonb_build_object('status', 'ALREADY'); end if;
  if v.status = 'CANCELLED' then return jsonb_build_object('status', 'CANCELLED'); end if;
  -- Same number and same name: the same client. Anything else becomes a client of its own.
  select c.id into v_client from public.clients c where c.workspace_id = v_workspace and c.status = 'ACTIVE' and c.phone = v.buyer_phone and lower(trim(c.name)) = lower(v.buyer_name) order by c.created_at limit 1;
  if v_client is null then
    insert into public.clients (workspace_id, name, type, phone, created_by, updated_by) values (v_workspace, v.buyer_name, 'INDIVIDUAL', v.buyer_phone, (select auth.uid()), (select auth.uid())) returning id into v_client;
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
revoke all on function private.guard_invoice_discount(), public.start_purchase(uuid, text, text, text, text[], boolean, integer, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.start_purchase(uuid, text, text, text, text[], boolean, integer, text, jsonb) to service_role;
