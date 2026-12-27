-- RUANG DIGITAL — Storefront: digital products sold through the OWNER's Lynk.id page, with a promo that ends by itself

create table public.store_products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  name text not null check (char_length(trim(name)) between 2 and 60),
  tagline text not null check (char_length(trim(tagline)) between 5 and 160),
  audience text not null default 'umum' check (audience in ('sekolah', 'usaha', 'umum')),
  cover_art text not null default 'buku' check (cover_art in ('tabel', 'web', 'hp', 'hitung', 'buku')),
  cover_color text not null default 'navy' check (cover_color in ('hijau', 'jingga', 'lime', 'navy', 'biru')),
  image_path text null check (image_path ~ '^([0-9a-f-]{36}\.(webp|jpg|png)|produk/[a-z0-9][a-z0-9-]{0,59}\.webp)$'),
  price numeric(12,0) not null check (price between 1000 and 100000000),
  promo_price numeric(12,0) null,
  promo_from date null,
  promo_until date null,
  buy_url text null check (buy_url ~ '^https://(www\.)?lynk\.id/[^\s"<>]+$' and char_length(buy_url) <= 300),
  sample_url text null check (sample_url ~ '^(https://[^\s"<>]+|/contoh/[a-zA-Z0-9][a-zA-Z0-9._-]*)$' and char_length(sample_url) <= 300),
  receives text not null check (char_length(trim(receives)) between 3 and 1000),
  needs text null check (char_length(trim(needs)) between 1 and 500),
  limits text null check (char_length(trim(limits)) between 1 and 500),
  sort_order integer not null default 0 check (sort_order between 0 and 999),
  is_published boolean not null default false,
  published_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_products_slug_unique unique (workspace_id, slug),
  constraint store_products_promo check (
    (promo_price is null and promo_from is null and promo_until is null)
    or (promo_price is not null and promo_until is not null and promo_price >= 1000 and promo_price < price and (promo_from is null or promo_from <= promo_until)))
);

create function private.track_store_product() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    -- A published address may already be shared, so it stays.
    if old.published_at is not null then new.slug := old.slug; end if;
    new.updated_at := now();
  end if;
  if tg_op <> 'DELETE' and new.is_published and new.published_at is null then new.published_at := now(); end if;
  if tg_op <> 'UPDATE' or (new.is_published, new.price, new.promo_price, new.promo_from, new.promo_until, new.buy_url) is distinct from (old.is_published, old.price, old.promo_price, old.promo_from, old.promo_until, old.buy_url) then
    insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
    values (coalesce(new.workspace_id, old.workspace_id), (select auth.uid()), case tg_op when 'INSERT' then 'CREATE' else tg_op end, 'store_products', coalesce(new.id, old.id),
      case when tg_op = 'INSERT' then null else to_jsonb(old) end, case when tg_op = 'DELETE' then null else to_jsonb(new) end);
  end if;
  return coalesce(new, old);
end;
$$;
create trigger trg_store_product_track before insert or update or delete on public.store_products for each row execute function private.track_store_product();

alter table public.store_products enable row level security;
create policy owner_aal2_required on public.store_products as restrictive for all to authenticated
  using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy store_products_owner_all on public.store_products for all to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'))
  with check (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'));
revoke all on table public.store_products from public, anon, authenticated, service_role;
grant select, delete on table public.store_products to authenticated;
grant insert (workspace_id, slug, name, tagline, audience, cover_art, cover_color, image_path, price, promo_price, promo_from, promo_until, buy_url, sample_url, receives, needs, limits, sort_order),
  update (slug, name, tagline, audience, cover_art, cover_color, image_path, price, promo_price, promo_from, promo_until, buy_url, sample_url, receives, needs, limits, sort_order, is_published) on public.store_products to authenticated;

-- Which of the OWNER's own works are free for anyone. A client's work never is, unless the OWNER says so.
alter table public.portfolio_items add column is_free boolean not null default false, add constraint portfolio_items_free_needs_url check (not is_free or live_url is not null);
grant insert (is_free), update (is_free) on public.portfolio_items to authenticated;
update public.portfolio_items set is_free = true where live_url is not null;

create or replace function public.get_public_portfolio() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'category', i.category, 'summary', i.summary, 'live_url', i.live_url, 'image_path', i.image_path, 'phone_image_path', i.phone_image_path,
    'story_problem', i.story_problem, 'story_built', i.story_built, 'story_result', i.story_result, 'is_free', i.is_free) order by i.is_featured desc, i.published_at desc), '[]')
  from (select * from public.portfolio_items where is_published order by is_featured desc, published_at desc limit 24) i;
$$;

-- What visitors see. The promo appears and disappears by date, in Jakarta time.
create function public.get_public_products() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', s.slug, 'name', s.name, 'tagline', s.tagline, 'audience', s.audience, 'cover_art', s.cover_art, 'cover_color', s.cover_color, 'image_path', s.image_path,
    'price', s.price, 'promo_price', case when s.promo then s.promo_price end, 'promo_until', case when s.promo then s.promo_until end,
    'buy_url', s.buy_url, 'sample_url', s.sample_url, 'receives', s.receives, 'needs', s.needs, 'limits', s.limits) order by s.sort_order, s.published_at desc), '[]')
  from (select *, promo_price is not null and (now() at time zone 'Asia/Jakarta')::date between coalesce(promo_from, '2020-01-01') and promo_until as promo
    from public.store_products where is_published order by sort_order, published_at desc limit 60) s;
$$;
revoke all on function private.track_store_product(), public.get_public_products() from public, anon, authenticated, service_role;
grant execute on function public.get_public_products() to service_role;
