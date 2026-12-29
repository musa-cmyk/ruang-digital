-- RUANG DIGITAL — Buying templates on the site (OWNER, 30 December 2026)
-- A visitor picks, sees where to pay, and says he has paid. The OWNER looks for the exact amount in his account and presses once:
-- the client, the invoice, the payment and the key are then made together.

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  number integer not null check (number > 0),
  submission_id uuid not null unique,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  buyer_name text not null check (char_length(trim(buyer_name)) between 2 and 80),
  buyer_phone text not null check (buyer_phone ~ '^\+[1-9][0-9]{8,14}$'),
  title text not null check (char_length(title) between 3 and 480),
  codes text[] not null default '{}' check (cardinality(codes) <= 200),
  all_templates boolean not null default false,
  price integer not null check (price between 1000 and 100000000),
  cut integer not null check (cut >= 0 and cut < price),
  amount integer not null generated always as (price - cut) stored,
  status text not null default 'WAITING' check (status in ('WAITING', 'CLAIMED', 'PAID', 'CANCELLED')),
  method text null check (method in ('QRIS', 'DANA', 'OVO', 'GOPAY', 'BANK')),
  claimed_at timestamptz null,
  paid_at timestamptz null,
  invoice_id uuid null references public.invoices(id) on delete set null,
  key_id uuid null references public.box_keys(id) on delete set null,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  constraint purchases_number unique (workspace_id, number),
  constraint purchases_buys_something check (all_templates or cardinality(codes) > 0)
);
comment on column public.purchases.cut is 'A few rupiah off, so every open purchase has an amount of its own and can be found in the account.';
create index purchases_recent on public.purchases (workspace_id, created_at desc);
create index purchases_invoice on public.purchases (invoice_id) where invoice_id is not null;
create index purchases_key on public.purchases (key_id) where key_id is not null;

alter table public.purchases enable row level security;
create policy owner_aal2_required on public.purchases as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy purchases_owner on public.purchases for select to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.purchases from public, anon, authenticated, service_role;
grant select on table public.purchases to authenticated;

-- The price is worked out by the site's server from the price list, never by the visitor's browser.
create function public.start_purchase(p_submission uuid, p_name text, p_phone text, p_title text, p_codes text[], p_all boolean, p_price integer, p_ip_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.purchases; v_workspace uuid; v_count integer; v_cut integer; v_try integer := 0; v_top integer;
begin
  if p_submission is null or coalesce(trim(p_ip_hash), '') = '' or coalesce(p_price, 0) < 1000 then raise exception 'Invalid purchase.' using errcode = '22023'; end if;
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
  insert into public.purchases (workspace_id, number, submission_id, buyer_name, buyer_phone, title, codes, all_templates, price, cut, ip_hash)
  values (v_workspace, (select coalesce(max(number), 0) + 1 from public.purchases where workspace_id = v_workspace), p_submission, trim(p_name), p_phone, trim(p_title),
    array(select distinct c from unnest(coalesce(p_codes, '{}')) c order by c), coalesce(p_all, false), p_price, v_cut, p_ip_hash) returning * into v;
  return jsonb_build_object('status', 'OK', 'token', v.token, 'number', v.number, 'is_new', true);
end;
$$;

-- What the buyer sees behind his own link. Where to pay is only shown while something has to be paid; the key only after it was.
create function public.get_purchase(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('number', v.number, 'name', v.buyer_name, 'title', v.title, 'price', v.price, 'cut', v.cut, 'amount', v.amount, 'status', v.status, 'method', v.method, 'created_at', v.created_at, 'paid_at', v.paid_at)
    || case v.status when 'PAID' then jsonb_build_object(
        'key', (select k.token from public.box_keys k where k.id = v.key_id and not k.is_closed),
        'invoice', (select i.public_token from public.invoices i where i.id = v.invoice_id and i.status = 'ISSUED'),
        'invoice_number', (select i.invoice_number from public.invoices i where i.id = v.invoice_id))
      when 'CANCELLED' then '{}'::jsonb
      else jsonb_build_object(
        'qris', (select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.workspace_id = v.workspace_id and w.is_active and w.provider = 'QRIS'),
        'wallets', (select coalesce(jsonb_agg(jsonb_build_object('provider', w.provider, 'number', w.number, 'holder_name', w.holder_name) order by array_position(array['DANA', 'OVO', 'GOPAY'], w.provider)), '[]') from public.e_wallets w where w.workspace_id = v.workspace_id and w.is_active and w.provider <> 'QRIS'),
        'bank', (select jsonb_build_object('bank_name', a.bank_name, 'account_number', a.account_number, 'account_holder_name', a.account_holder_name) from public.bank_accounts a where a.workspace_id = v.workspace_id and a.status = 'ACTIVE' and a.is_default)) end
  from public.purchases v where v.token = p_token;
$$;

-- "I have paid." Only the first time gives NEW, so the OWNER gets one message.
create function public.claim_purchase(p_token text, p_method text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.purchases;
begin
  if p_method is null or p_method not in ('QRIS', 'DANA', 'OVO', 'GOPAY', 'BANK') then raise exception 'Invalid method.' using errcode = '22023'; end if;
  select * into v from public.purchases where token = p_token for update;
  if v.id is null then return jsonb_build_object('status', 'UNKNOWN'); end if;
  if v.status = 'CLAIMED' then update public.purchases set method = p_method where id = v.id; return jsonb_build_object('status', 'SAME'); end if;
  if v.status <> 'WAITING' then return jsonb_build_object('status', v.status); end if;
  update public.purchases set status = 'CLAIMED', method = p_method, claimed_at = now() where id = v.id;
  return jsonb_build_object('status', 'NEW', 'number', v.number, 'amount', v.amount);
end;
$$;

-- The OWNER has seen the money. Pressing twice changes nothing.
create function public.confirm_purchase(p_id uuid, p_method text) returns jsonb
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
  v_invoice := public.save_invoice_draft(null, v_client, v_today, null, jsonb_build_array(jsonb_build_object('description', v.title, 'quantity', 1, 'unit', 'paket', 'unit_price', v.amount)));
  perform public.issue_invoice(v_invoice);
  perform public.record_invoice_payment(v.id, v_invoice, v.amount, case when p_method = 'BANK' then 'BANK_TRANSFER' else 'E_WALLET' end, v_today, 'Pembelian nomor ' || v.number || case when p_method = 'BANK' then '' else ', ' || p_method end);
  -- Price 0: the money is already written down with the invoice.
  v_key := public.create_box_key(v.buyer_name, v.codes, v.all_templates, 0);
  update public.purchases set status = 'PAID', method = p_method, paid_at = now(), invoice_id = v_invoice, key_id = (select k.id from public.box_keys k where k.token = v_key) where id = v.id;
  return jsonb_build_object('status', 'OK');
end;
$$;

create function public.cancel_purchase(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin
  update public.purchases set status = 'CANCELLED' where id = p_id and workspace_id = v_workspace and status in ('WAITING', 'CLAIMED');
  return case when found then 'OK' else 'UNKNOWN' end;
end;
$$;

revoke all on function public.start_purchase(uuid, text, text, text, text[], boolean, integer, text), public.get_purchase(text), public.claim_purchase(text, text), public.confirm_purchase(uuid, text), public.cancel_purchase(uuid) from public, anon, authenticated, service_role;
grant execute on function public.start_purchase(uuid, text, text, text, text[], boolean, integer, text), public.get_purchase(text), public.claim_purchase(text, text) to service_role;
grant execute on function public.confirm_purchase(uuid, text), public.cancel_purchase(uuid) to authenticated;
