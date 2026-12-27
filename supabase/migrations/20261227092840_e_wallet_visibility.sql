-- RUANG DIGITAL — Show or hide an e-wallet or the QRIS code on invoices with one tap (OWNER, 27 December 2026)
-- No code is needed here: it cannot change a number, only whether the one saved with a code is listed.

create function public.set_e_wallet_shown(p_provider text, p_shown boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace();
begin
  if p_shown is null then raise exception 'Choice is required.' using errcode = '22023'; end if;
  update public.e_wallets set is_active = p_shown, updated_at = now() where workspace_id = v_workspace and provider = p_provider and is_active <> p_shown;
  if not found and not exists (select 1 from public.e_wallets where workspace_id = v_workspace and provider = p_provider) then
    raise exception 'E-wallet not found.' using errcode = 'P0001';
  end if;
end;
$$;
revoke all on function public.set_e_wallet_shown(text, boolean) from public, anon, authenticated, service_role;
grant execute on function public.set_e_wallet_shown(text, boolean) to authenticated;
