-- RUANG DIGITAL — Paying an invoice through DANA, OVO or GoPay (OWNER, 27 December 2026)
-- One number per e-wallet, shown only on an invoice's private page. The transfer is checked and recorded by the OWNER, like a bank transfer.

create table public.e_wallets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  provider text not null check (provider in ('DANA', 'OVO', 'GOPAY')),
  number text not null check (number ~ '^08[0-9]{8,11}$'),
  holder_name text not null check (char_length(trim(holder_name)) between 2 and 80),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint e_wallets_one_per_provider unique (workspace_id, provider)
);
create trigger trg_audit_e_wallets after insert or update or delete on public.e_wallets for each row execute function private.log_settings_audit();

alter table public.e_wallets enable row level security;
create policy owner_aal2_required on public.e_wallets as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy e_wallets_owner_select on public.e_wallets for select to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.e_wallets from public, anon, authenticated, service_role;
grant select on table public.e_wallets to authenticated;

-- Where money goes always needs a code, even when signing in does not: the same rule as for bank accounts.
create function public.save_e_wallet(p_provider text, p_number text, p_holder text, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin
  if coalesce((select auth.jwt())->>'aal', '') <> 'aal2' then raise exception 'A code is required to change where money goes.' using errcode = '42501'; end if;
  insert into public.e_wallets (workspace_id, provider, number, holder_name, is_active)
  values (v_workspace, p_provider, p_number, trim(p_holder), coalesce(p_active, true))
  on conflict (workspace_id, provider) do update set number = excluded.number, holder_name = excluded.holder_name, is_active = excluded.is_active, updated_at = now();
end;
$$;
revoke all on function public.save_e_wallet(text, text, text, boolean) from public, anon, authenticated, service_role;
grant execute on function public.save_e_wallet(text, text, text, boolean) to authenticated;

alter table public.payments drop constraint payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('BANK_TRANSFER', 'E_WALLET', 'CASH', 'OTHER', 'GATEWAY'));

-- Unchanged except for the new method.
create or replace function public.record_invoice_payment(p_request_id uuid, p_invoice_id uuid, p_amount numeric, p_method text, p_paid_on date, p_reference text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_invoice public.invoices%rowtype; v_payment public.payments%rowtype;
begin
  if p_request_id is null or p_method is null or p_method not in ('BANK_TRANSFER', 'E_WALLET', 'CASH', 'OTHER') then raise exception 'Invalid payment.' using errcode = 'P0001'; end if;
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

-- Unchanged except for the active e-wallets.
create or replace function public.get_public_invoice(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'invoice_number', i.invoice_number, 'status', i.status, 'issued_at', i.issued_at, 'due_date', i.due_date, 'notes', i.notes,
    'total', i.total, 'paid', private.invoice_paid(i.id), 'client_name', c.name,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('description', t.description, 'quantity', t.quantity, 'unit', t.unit, 'unit_price', t.unit_price, 'total', t.total) order by t.sort_order), '[]') from public.invoice_items t where t.invoice_id = i.id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email) from public.business_profiles b where b.workspace_id = i.workspace_id),
    'bank', (select jsonb_build_object('bank_name', a.bank_name, 'account_number', a.account_number, 'account_holder_name', a.account_holder_name) from public.bank_accounts a where a.workspace_id = i.workspace_id and a.status = 'ACTIVE' and a.is_default),
    'wallets', (select coalesce(jsonb_agg(jsonb_build_object('provider', w.provider, 'number', w.number, 'holder_name', w.holder_name) order by array_position(array['DANA', 'OVO', 'GOPAY'], w.provider)), '[]') from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active),
    'pending_orders', (select coalesce(jsonb_agg(p.order_id), '[]') from (select g.order_id from public.gateway_transactions g where g.invoice_id = i.id and g.status = 'PENDING' and g.redirect_url is not null and g.created_at > now() - interval '3 days' order by g.created_at desc limit 3) p)
  )
  from public.invoices i join public.clients c on c.id = i.client_id
  where i.public_token = p_token and i.status <> 'DRAFT';
$$;
