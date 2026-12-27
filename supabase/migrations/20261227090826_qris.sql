-- RUANG DIGITAL — One QRIS code on invoices (OWNER, 27 December 2026)
-- Kept beside the e-wallets, with the same rules: written through save_e_wallet, which always needs a code.
-- For QRIS, "number" is the text inside the merchant's reusable code and "holder_name" the merchant name in it.

alter table public.e_wallets drop constraint e_wallets_provider_check, drop constraint e_wallets_number_check;
alter table public.e_wallets
  add constraint e_wallets_provider_check check (provider in ('DANA', 'OVO', 'GOPAY', 'QRIS')),
  add constraint e_wallets_number_check check (case when provider = 'QRIS' then number ~ '^000201' and char_length(number) between 60 and 512 else number ~ '^08[0-9]{8,11}$' end);

-- Unchanged except for the QRIS code, which has its own key.
create or replace function public.get_public_invoice(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'invoice_number', i.invoice_number, 'status', i.status, 'issued_at', i.issued_at, 'due_date', i.due_date, 'notes', i.notes,
    'total', i.total, 'paid', private.invoice_paid(i.id), 'client_name', c.name,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('description', t.description, 'quantity', t.quantity, 'unit', t.unit, 'unit_price', t.unit_price, 'total', t.total) order by t.sort_order), '[]') from public.invoice_items t where t.invoice_id = i.id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email) from public.business_profiles b where b.workspace_id = i.workspace_id),
    'bank', (select jsonb_build_object('bank_name', a.bank_name, 'account_number', a.account_number, 'account_holder_name', a.account_holder_name) from public.bank_accounts a where a.workspace_id = i.workspace_id and a.status = 'ACTIVE' and a.is_default),
    'wallets', (select coalesce(jsonb_agg(jsonb_build_object('provider', w.provider, 'number', w.number, 'holder_name', w.holder_name) order by array_position(array['DANA', 'OVO', 'GOPAY'], w.provider)), '[]') from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider <> 'QRIS'),
    'qris', (select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider = 'QRIS'),
    'pending_orders', (select coalesce(jsonb_agg(p.order_id), '[]') from (select g.order_id from public.gateway_transactions g where g.invoice_id = i.id and g.status = 'PENDING' and g.redirect_url is not null and g.created_at > now() - interval '3 days' order by g.created_at desc limit 3) p)
  )
  from public.invoices i join public.clients c on c.id = i.client_id
  where i.public_token = p_token and i.status <> 'DRAFT';
$$;
