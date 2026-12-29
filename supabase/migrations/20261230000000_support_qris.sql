-- RUANG DIGITAL — The OWNER's QRIS for people who want to support the free apps. Only the QRIS, never an e-wallet or bank number, and only while it is switched on.
create function public.get_support_qris() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.provider = 'QRIS' and w.is_active order by w.updated_at desc limit 1;
$$;
revoke all on function public.get_support_qris() from public, anon, authenticated, service_role;
grant execute on function public.get_support_qris() to service_role;
