-- RUANG DIGITAL — Prices of templates, packages, invitations and services, set by the OWNER. A code without a row keeps the price written in the program.
-- Store products keep their own price and promo in store_products.

create table public.price_list (
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  code text not null check (code ~ '^((TEMPLATE|UNDANGAN|JASA)-[A-Z]{2,12}|[A-Z]-[0-9]{1,3})$'),
  price integer not null check (price between 1000 and 100000000),
  promo_price integer null,
  promo_from date null,
  promo_until date null,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, code),
  constraint price_list_promo check (
    (promo_price is null and promo_from is null and promo_until is null)
    or (promo_price is not null and promo_price >= 1000 and promo_price < price and (promo_from is null or promo_until is null or promo_from <= promo_until)))
);

create function private.track_price() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'DELETE' then new.updated_at := now(); end if;
  if tg_op <> 'UPDATE' or (new.price, new.promo_price, new.promo_from, new.promo_until) is distinct from (old.price, old.promo_price, old.promo_from, old.promo_until) then
    insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
    values (coalesce(new.workspace_id, old.workspace_id), (select auth.uid()), case tg_op when 'INSERT' then 'CREATE' else tg_op end, 'price_list', coalesce(new.workspace_id, old.workspace_id),
      case when tg_op = 'INSERT' then null else to_jsonb(old) end, case when tg_op = 'DELETE' then null else to_jsonb(new) end);
  end if;
  return coalesce(new, old);
end;
$$;
create trigger trg_price_track before insert or update or delete on public.price_list for each row execute function private.track_price();

alter table public.price_list enable row level security;
create policy owner_aal2_required on public.price_list as restrictive for all to authenticated
  using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy price_list_owner_all on public.price_list for all to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'))
  with check (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'));
revoke all on table public.price_list from public, anon, authenticated, service_role;
grant select, delete, insert (workspace_id, code, price, promo_price, promo_from, promo_until), update (workspace_id, code, price, promo_price, promo_from, promo_until) on table public.price_list to authenticated;

-- What visitors see. The promo appears and disappears by date, in Jakarta time.
create function public.get_public_prices() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', p.code, 'price', p.price, 'promo_price', case when p.promo then p.promo_price end, 'promo_until', case when p.promo then p.promo_until end) order by p.code), '[]')
  from (select *, promo_price is not null and (now() at time zone 'Asia/Jakarta')::date between coalesce(promo_from, '-infinity') and coalesce(promo_until, 'infinity') as promo from public.price_list) p;
$$;
revoke all on function private.track_price(), public.get_public_prices() from public, anon, authenticated, service_role;
grant execute on function public.get_public_prices() to service_role;

-- An invitation keeps the price it was ordered at, also when a promo starts or ends before it is paid. Null: the price written in the program.
alter table public.invitations add column price integer null check (price between 1000 and 100000000);
grant select (price) on table public.invitations to authenticated;
create function private.keep_invitation_price() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.price := (select case when l.promo_price is not null and (now() at time zone 'Asia/Jakarta')::date between coalesce(l.promo_from, '-infinity') and coalesce(l.promo_until, 'infinity') then l.promo_price else l.price end
    from public.price_list l where l.workspace_id = new.workspace_id and l.code = 'UNDANGAN-' || new.wanted);
  return new;
end;
$$;
create trigger trg_invitation_price before insert on public.invitations for each row execute function private.keep_invitation_price();
create trigger trg_invitation_price_change before update of wanted on public.invitations for each row when (new.wanted is distinct from old.wanted) execute function private.keep_invitation_price();
revoke all on function private.keep_invitation_price() from public, anon, authenticated, service_role;

create or replace function public.get_invitation_form(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('slug', i.slug, 'number', i.number, 'kind', i.kind, 'model', i.model, 'plan', i.plan, 'wanted', i.wanted, 'price', i.price, 'data', i.data, 'expires_at', i.expires_at, 'photos', private.invitation_photo_list(i.id, 'BASIC'),
    'state', case when i.is_hidden then 'HIDDEN' when i.expires_at < now() then 'EXPIRED' else 'OPEN' end,
    'qris', case when i.wanted is distinct from i.plan then (select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider = 'QRIS') end)
  from public.invitations i where i.edit_token = p_token;
$$;
