-- RUANG DIGITAL — Visitors may leave a review on the website. It waits for the OWNER, who cannot rewrite it.

alter table public.testimonials
  add column about text null check (char_length(trim(about)) between 1 and 100),
  add column submission_id uuid null unique,
  add column ip_hash text null check (char_length(ip_hash) <= 128);
alter table public.testimonials drop constraint testimonials_source_check;
alter table public.testimonials add constraint testimonials_source_check check (source in ('OWNER', 'CLIENT', 'VISITOR'));

create or replace function private.track_testimonial() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_before boolean := case when tg_op = 'INSERT' then false else old.is_published end; v_after boolean := case when tg_op = 'DELETE' then false else new.is_published end;
begin
  if tg_op = 'UPDATE' then
    new.public_token := old.public_token;
    if old.source in ('CLIENT', 'VISITOR') and (new.quote, new.author_name, new.author_role, new.allowed) is distinct from (old.quote, old.author_name, old.author_role, old.allowed) then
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

-- Enough for three moving rows.
create or replace function public.get_public_testimonials() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'quote', t.quote, 'author_name', t.author_name, 'author_role', t.author_role, 'avatar', t.avatar) order by t.published_at desc), '[]')
  from (select * from public.testimonials where is_published order by published_at desc limit 36) t;
$$;

create function public.submit_visitor_testimonial(p_submission_id uuid, p_name text, p_role text, p_quote text, p_avatar text, p_about text, p_ip_hash text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid; v_count integer; v_id uuid;
begin
  if p_submission_id is null or coalesce(trim(p_ip_hash), '') = '' or coalesce(trim(p_quote), '') = '' or coalesce(trim(p_name), '') = '' then
    raise exception 'Invalid review.' using errcode = '22023';
  end if;
  -- The workspace is resolved here, never supplied by the caller.
  select count(distinct workspace_id), min(workspace_id::text)::uuid into v_count, v_workspace from public.user_profiles where role = 'OWNER' and status = 'ACTIVE';
  if v_count <> 1 then raise exception 'Reviews require exactly one active OWNER workspace.' using errcode = 'P0001'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('visitor_testimonial:' || v_workspace::text, 0));
  if exists (select 1 from public.testimonials where submission_id = p_submission_id) then return 'ACCEPTED'; end if;
  if (select count(*) filter (where ip_hash = p_ip_hash) >= 3 or count(*) >= 40 from public.testimonials where workspace_id = v_workspace and source = 'VISITOR' and created_at > now() - interval '1 day') then
    return 'RATE_LIMITED';
  end if;
  insert into public.testimonials (workspace_id, recipient_name, source, author_name, author_role, quote, avatar, about, allowed, submitted_at, submission_id, ip_hash)
  values (v_workspace, trim(p_name), 'VISITOR', trim(p_name), nullif(trim(p_role), ''), trim(p_quote), p_avatar, nullif(trim(p_about), ''), true, now(), p_submission_id, p_ip_hash)
  returning id into v_id;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (v_workspace, null, 'VISITOR_SUBMIT', 'testimonials', v_id, null, jsonb_build_object('author_name', trim(p_name)));
  return 'ACCEPTED';
end;
$$;
revoke all on function public.submit_visitor_testimonial(uuid, text, text, text, text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.submit_visitor_testimonial(uuid, text, text, text, text, text, text) to service_role;
