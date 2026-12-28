-- RUANG DIGITAL — Visitors rate the works and ask for improvements of the free ones.
-- Stars and likes are shown to everyone. Dislikes are shown to the OWNER only.

create table public.work_ratings (
  portfolio_item_id uuid not null references public.portfolio_items(id) on delete cascade,
  visitor text not null check (char_length(visitor) between 1 and 128),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  stars smallint null check (stars between 1 and 5),
  vote smallint null check (vote in (-1, 1)),
  ip_hash text not null check (char_length(ip_hash) between 1 and 128),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (portfolio_item_id, visitor),
  check (stars is not null or vote is not null)
);
create index work_ratings_ip on public.work_ratings (ip_hash, created_at);
create index work_ratings_workspace on public.work_ratings (workspace_id);

create table public.work_feedback (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  portfolio_item_id uuid not null references public.portfolio_items(id) on delete cascade,
  submission_id uuid not null unique,
  name text null check (char_length(trim(name)) between 1 and 60),
  message text not null check (char_length(trim(message)) between 5 and 600),
  status text not null default 'NEW' check (status in ('NEW', 'DONE')),
  ip_hash text not null check (char_length(ip_hash) between 1 and 128),
  created_at timestamptz not null default now()
);
create index work_feedback_workspace on public.work_feedback (workspace_id, created_at desc);
create index work_feedback_item on public.work_feedback (portfolio_item_id);

alter table public.work_ratings enable row level security;
alter table public.work_feedback enable row level security;
create policy owner_aal2_required on public.work_ratings as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy owner_aal2_required on public.work_feedback as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy work_ratings_owner_select on public.work_ratings for select to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
create policy work_feedback_owner_all on public.work_feedback for all to authenticated
  using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'))
  with check (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.work_ratings, public.work_feedback from public, anon, authenticated, service_role;
-- The OWNER reads the ratings but cannot change them, so the numbers on the site stay real.
grant select on table public.work_ratings to authenticated;
-- The OWNER cannot rewrite what a visitor wrote.
grant select, delete, update (status) on table public.work_feedback to authenticated;

create function private.work_score(p_item uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('rating', round(avg(stars), 1), 'rating_count', count(stars), 'likes', count(*) filter (where vote = 1)) from public.work_ratings where portfolio_item_id = p_item;
$$;

-- Same list as before, plus what visitors think of each work. Dislikes are left out on purpose.
create or replace function public.get_public_portfolio() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'category', i.category, 'summary', i.summary, 'live_url', i.live_url, 'image_path', i.image_path, 'phone_image_path', i.phone_image_path,
    'story_problem', i.story_problem, 'story_built', i.story_built, 'story_result', i.story_result, 'is_free', i.is_free) || private.work_score(i.id) order by i.is_featured desc, i.published_at desc), '[]')
  from (select * from public.portfolio_items where is_published order by is_featured desc, published_at desc limit 24) i;
$$;

-- One opinion per browser and work. Sending again replaces it; sending nothing takes it back.
create function public.rate_work(p_item uuid, p_visitor text, p_ip_hash text, p_stars integer, p_vote integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid;
begin
  if p_item is null or coalesce(trim(p_visitor), '') = '' or coalesce(trim(p_ip_hash), '') = '' then raise exception 'Invalid rating.' using errcode = '22023'; end if;
  select workspace_id into v_workspace from public.portfolio_items where id = p_item and is_published;
  if v_workspace is null then return jsonb_build_object('status', 'UNKNOWN'); end if;
  if p_stars is null and p_vote is null then
    delete from public.work_ratings where portfolio_item_id = p_item and visitor = p_visitor;
  else
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('rate_work:' || p_ip_hash, 0));
    if not exists (select 1 from public.work_ratings where portfolio_item_id = p_item and visitor = p_visitor) and
      (select count(*) filter (where portfolio_item_id = p_item) >= 5 or count(*) >= 60 from public.work_ratings where ip_hash = p_ip_hash and created_at > now() - interval '1 day') then
      return jsonb_build_object('status', 'RATE_LIMITED');
    end if;
    insert into public.work_ratings (portfolio_item_id, visitor, workspace_id, stars, vote, ip_hash) values (p_item, p_visitor, v_workspace, p_stars, p_vote, p_ip_hash)
    on conflict (portfolio_item_id, visitor) do update set stars = excluded.stars, vote = excluded.vote, updated_at = now();
  end if;
  return private.work_score(p_item) || jsonb_build_object('status', 'OK');
end;
$$;

create function public.submit_work_feedback(p_submission_id uuid, p_item uuid, p_name text, p_message text, p_ip_hash text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid; v_title text; v_id uuid;
begin
  if p_submission_id is null or coalesce(trim(p_ip_hash), '') = '' or coalesce(trim(p_message), '') = '' then raise exception 'Invalid feedback.' using errcode = '22023'; end if;
  select workspace_id, title into v_workspace, v_title from public.portfolio_items where id = p_item and is_published and is_free;
  if v_workspace is null then return 'UNKNOWN'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('work_feedback:' || v_workspace::text, 0));
  if exists (select 1 from public.work_feedback where submission_id = p_submission_id) then return 'ACCEPTED'; end if;
  if (select count(*) filter (where ip_hash = p_ip_hash) >= 5 or count(*) >= 60 from public.work_feedback where workspace_id = v_workspace and created_at > now() - interval '1 day') then return 'RATE_LIMITED'; end if;
  insert into public.work_feedback (workspace_id, portfolio_item_id, submission_id, name, message, ip_hash) values (v_workspace, p_item, p_submission_id, nullif(trim(p_name), ''), trim(p_message), p_ip_hash) returning id into v_id;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state) values (v_workspace, null, 'VISITOR_SUBMIT', 'work_feedback', v_id, null, jsonb_build_object('title', v_title));
  return 'ACCEPTED';
end;
$$;

revoke all on function private.work_score(uuid), public.rate_work(uuid, text, text, integer, integer), public.submit_work_feedback(uuid, uuid, text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.rate_work(uuid, text, text, integer, integer), public.submit_work_feedback(uuid, uuid, text, text, text) to service_role;
