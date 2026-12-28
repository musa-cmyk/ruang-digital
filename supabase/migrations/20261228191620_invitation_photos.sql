-- RUANG DIGITAL — Photos in digital invitations. They live beside the invitation and disappear with it.

create table public.invitation_photos (
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  place text not null check (place in ('pair', 'venue', 'one', 'two')),
  version text not null check (version ~ '^[0-9a-f]{8}$'),
  mime text not null check (mime in ('image/webp', 'image/jpeg')),
  body bytea not null check (octet_length(body) between 100 and 240000),
  size integer not null check (size > 0),
  updated_at timestamptz not null default now(),
  primary key (invitation_id, place)
);
alter table public.invitation_photos enable row level security;
-- Nobody reads this table directly. The functions below hand out one photo at a time.
create policy invitation_photos_closed on public.invitation_photos as restrictive for all to authenticated using (false) with check (false);
revoke all on table public.invitation_photos from public, anon, authenticated, service_role;

create function private.invitation_places(p_plan text) returns text[]
language sql immutable set search_path = '' as $$ select case when p_plan is null or p_plan = 'FREE' then array['pair', 'venue'] else array['pair', 'one', 'two', 'venue'] end $$;
create function private.invitation_photo_list(p_id uuid, p_plan text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(f.place, f.version), '{}') from public.invitation_photos f where f.invitation_id = p_id and f.place = any (private.invitation_places(p_plan));
$$;

-- The edit link decides whose photo it is. An empty body takes the photo away. All photos together stay under a ceiling, so storage never fills up.
create function public.save_invitation_photo(p_token text, p_place text, p_mime text, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.invitations; v_body bytea; v_version text;
begin
  select * into v from public.invitations where edit_token = p_token for update;
  if v.id is null or v.expires_at < now() then return jsonb_build_object('status', 'UNKNOWN'); end if;
  if v.is_hidden then return jsonb_build_object('status', 'HIDDEN'); end if;
  if p_body is null then
    delete from public.invitation_photos where invitation_id = v.id and place = p_place;
    return jsonb_build_object('status', 'OK', 'version', null);
  end if;
  if not (p_place = any (private.invitation_places(v.wanted))) then return jsonb_build_object('status', 'NOT_IN_PLAN'); end if;
  v_body := decode(p_body, 'base64');
  if (select coalesce(sum(f.size), 0) from public.invitation_photos f where not (f.invitation_id = v.id and f.place = p_place)) + octet_length(v_body) > 200000000 then return jsonb_build_object('status', 'FULL'); end if;
  v_version := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  insert into public.invitation_photos (invitation_id, place, version, mime, body, size) values (v.id, p_place, v_version, p_mime, v_body, octet_length(v_body))
  on conflict (invitation_id, place) do update set version = excluded.version, mime = excluded.mime, body = excluded.body, size = excluded.size, updated_at = now();
  return jsonb_build_object('status', 'OK', 'version', v_version);
end;
$$;

-- A guest needs a live invitation. The maker sees his photos before it is live, through the edit link.
create function public.get_invitation_photo(p_slug text, p_token text, p_place text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('mime', f.mime, 'version', f.version, 'body', translate(encode(f.body, 'base64'), E'\n', ''))
  from public.invitations i join public.invitation_photos f on f.invitation_id = i.id and f.place = p_place
  where case when p_token is not null then i.edit_token = p_token else i.slug = p_slug and i.plan is not null and not i.is_hidden and i.expires_at > now() and p_place = any (private.invitation_places(i.plan)) end;
$$;

create or replace function public.get_invitation(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when i.plan is null or i.is_hidden then jsonb_build_object('state', 'CLOSED') when i.expires_at < now() then jsonb_build_object('state', 'EXPIRED')
    else jsonb_build_object('state', 'LIVE', 'kind', i.kind, 'model', i.model, 'plan', i.plan, 'data', i.data, 'photos', private.invitation_photo_list(i.id, i.plan)) end
  from public.invitations i where i.slug = p_slug;
$$;

create or replace function public.get_invitation_form(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('slug', i.slug, 'number', i.number, 'kind', i.kind, 'model', i.model, 'plan', i.plan, 'wanted', i.wanted, 'data', i.data, 'expires_at', i.expires_at, 'photos', private.invitation_photo_list(i.id, 'BASIC'),
    'state', case when i.is_hidden then 'HIDDEN' when i.expires_at < now() then 'EXPIRED' else 'OPEN' end,
    'qris', case when i.wanted is distinct from i.plan then (select jsonb_build_object('payload', w.number, 'name', w.holder_name) from public.e_wallets w where w.workspace_id = i.workspace_id and w.is_active and w.provider = 'QRIS') end)
  from public.invitations i where i.edit_token = p_token;
$$;

revoke all on function private.invitation_places(text), private.invitation_photo_list(uuid, text), public.save_invitation_photo(text, text, text, text), public.get_invitation_photo(text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.save_invitation_photo(text, text, text, text), public.get_invitation_photo(text, text, text) to service_role;
