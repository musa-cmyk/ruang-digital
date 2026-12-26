-- RUANG DIGITAL — Testimonials: written by the client through a secret link, or typed in by the OWNER with the client's permission
-- Nothing is public until the OWNER publishes it, and the OWNER cannot rewrite what a client sent.

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  recipient_name text not null check (char_length(trim(recipient_name)) between 1 and 100),
  public_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  source text not null default 'OWNER' check (source in ('OWNER', 'CLIENT')),
  author_name text null check (char_length(trim(author_name)) between 2 and 60),
  author_role text null check (char_length(trim(author_role)) between 1 and 80),
  quote text null check (char_length(trim(quote)) between 10 and 320),
  avatar text not null default 'pria' check (avatar in ('pria', 'wanita', 'hijab', 'peci', 'kacamata', 'topi')),
  allowed boolean not null default false,
  is_published boolean not null default false,
  submitted_at timestamptz null,
  published_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint testimonial_ready_to_publish check (not is_published or (allowed and quote is not null and author_name is not null))
);
create index idx_testimonials_workspace on public.testimonials (workspace_id, created_at desc);

create function private.track_testimonial() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_before boolean := case when tg_op = 'INSERT' then false else old.is_published end; v_after boolean := case when tg_op = 'DELETE' then false else new.is_published end;
begin
  if tg_op = 'UPDATE' then
    new.public_token := old.public_token;
    if old.source = 'CLIENT' and (new.quote, new.author_name, new.author_role, new.allowed) is distinct from (old.quote, old.author_name, old.author_role, old.allowed) then
      raise exception 'testimonial_client_words_locked' using errcode = '23514';
    end if;
  end if;
  if v_before <> v_after then
    insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
    values (coalesce(new.workspace_id, old.workspace_id), (select auth.uid()), case when v_after then 'PUBLISH' else 'UNPUBLISH' end, 'testimonials', coalesce(new.id, old.id),
      jsonb_build_object('is_published', v_before), jsonb_build_object('is_published', v_after, 'author_name', coalesce(new.author_name, old.author_name)));
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.updated_at := now();
  if v_after and not v_before then new.published_at := now(); end if;
  return new;
end;
$$;
create trigger trg_testimonial_track before insert or update or delete on public.testimonials for each row execute function private.track_testimonial();

alter table public.testimonials enable row level security;
create policy owner_aal2_required on public.testimonials as restrictive for all to authenticated
  using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy testimonials_owner_all on public.testimonials for all to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'))
  with check (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'));
revoke all on table public.testimonials from public, anon, authenticated, service_role;
grant select, delete on table public.testimonials to authenticated;
grant insert (workspace_id, recipient_name, author_name, author_role, quote, avatar, allowed) on public.testimonials to authenticated;
grant update (author_name, author_role, quote, avatar, allowed, is_published) on public.testimonials to authenticated;

-- What visitors see: no internal identifiers beyond the row's own, no link token.
create function public.get_public_testimonials() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'quote', t.quote, 'author_name', t.author_name, 'author_role', t.author_role, 'avatar', t.avatar) order by t.published_at desc), '[]')
  from (select * from public.testimonials where is_published order by published_at desc limit 12) t;
$$;

create function public.get_testimonial_request(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('recipient_name', t.recipient_name, 'state', case when t.quote is null then 'OPEN' else 'SENT' end) from public.testimonials t where t.public_token = p_token;
$$;

-- One answer per link. Accepting permission is part of sending.
create function public.submit_testimonial(p_token text, p_name text, p_role text, p_quote text, p_avatar text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_row public.testimonials%rowtype;
begin
  select * into v_row from public.testimonials where public_token = p_token for update;
  if v_row.id is null then return 'UNKNOWN'; end if;
  if v_row.quote is not null then return 'SENT'; end if;
  update public.testimonials set source = 'CLIENT', author_name = trim(p_name), author_role = nullif(trim(p_role), ''), quote = trim(p_quote), avatar = p_avatar, allowed = true, submitted_at = now() where id = v_row.id;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (v_row.workspace_id, null, 'CLIENT_SUBMIT', 'testimonials', v_row.id, null, jsonb_build_object('author_name', trim(p_name)));
  return 'OK';
end;
$$;

revoke all on function private.track_testimonial(), public.get_public_testimonials(), public.get_testimonial_request(text), public.submit_testimonial(text, text, text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.get_public_testimonials(), public.get_testimonial_request(text), public.submit_testimonial(text, text, text, text, text) to service_role;
