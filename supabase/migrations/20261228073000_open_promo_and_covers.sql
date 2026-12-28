-- RUANG DIGITAL — A promo may run until the OWNER stops it, and a product may have its own cover picture

alter table public.store_products
  add column cover_path text null check (cover_path ~ '^([0-9a-f-]{36}\.(webp|jpg|png)|produk/[a-z0-9][a-z0-9-]{0,59}\.webp)$'),
  drop constraint store_products_promo,
  add constraint store_products_promo check (
    (promo_price is null and promo_from is null and promo_until is null)
    or (promo_price is not null and promo_price >= 1000 and promo_price < price and (promo_from is null or promo_until is null or promo_from <= promo_until)));
grant insert (cover_path), update (cover_path) on public.store_products to authenticated;

create or replace function public.get_public_products() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', s.slug, 'name', s.name, 'tagline', s.tagline, 'audience', s.audience, 'cover_art', s.cover_art, 'cover_color', s.cover_color, 'cover_path', s.cover_path, 'image_path', s.image_path,
    'price', s.price, 'promo_price', case when s.promo then s.promo_price end, 'promo_until', case when s.promo then s.promo_until end,
    'buy_url', s.buy_url, 'sample_url', s.sample_url, 'receives', s.receives, 'needs', s.needs, 'limits', s.limits) order by s.sort_order, s.published_at desc), '[]')
  from (select *, promo_price is not null and (now() at time zone 'Asia/Jakarta')::date between coalesce(promo_from, '-infinity') and coalesce(promo_until, 'infinity') as promo
    from public.store_products where is_published order by sort_order, published_at desc limit 60) s;
$$;
