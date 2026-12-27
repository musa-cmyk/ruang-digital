-- RUANG DIGITAL — A page per work (story, phone picture, testimonials), testimonials tied to works and projects, and a visitor count without cookies

alter table public.portfolio_items
  add column phone_image_path text null constraint portfolio_items_phone_image_path_check
    check (phone_image_path ~ '^([0-9a-f-]{36}\.(webp|jpg|png)|karya/[a-z0-9][a-z0-9-]{0,59}\.webp)$'),
  add column story_problem text null check (char_length(trim(story_problem)) between 1 and 800),
  add column story_built text null check (char_length(trim(story_built)) between 1 and 800),
  add column story_result text null check (char_length(trim(story_result)) between 1 and 800);
grant insert (phone_image_path, story_problem, story_built, story_result), update (phone_image_path, story_problem, story_built, story_result) on public.portfolio_items to authenticated;

create or replace function public.get_public_portfolio() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'category', i.category, 'summary', i.summary, 'live_url', i.live_url, 'image_path', i.image_path, 'phone_image_path', i.phone_image_path,
    'story_problem', i.story_problem, 'story_built', i.story_built, 'story_result', i.story_result) order by i.is_featured desc, i.published_at desc), '[]')
  from (select * from public.portfolio_items where is_published order by is_featured desc, published_at desc limit 24) i;
$$;

-- Which work a testimonial is about (shown with it), and which project it was asked for (one request per project).
alter table public.testimonials
  add column portfolio_item_id uuid null references public.portfolio_items(id) on delete set null,
  add column project_id uuid null unique references public.projects(id) on delete set null;
create index idx_testimonials_work on public.testimonials (portfolio_item_id);
grant insert (portfolio_item_id, project_id), update (portfolio_item_id) on public.testimonials to authenticated;
drop policy testimonials_owner_all on public.testimonials;
create policy testimonials_owner_all on public.testimonials for all to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'))
  with check (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE')
    and (portfolio_item_id is null or exists (select 1 from public.portfolio_items i where i.id = portfolio_item_id))
    and (project_id is null or exists (select 1 from public.projects p where p.id = project_id)));

create or replace function public.get_public_testimonials() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'quote', t.quote, 'author_name', t.author_name, 'author_role', t.author_role, 'avatar', t.avatar, 'work_id', t.work_id) order by t.published_at desc), '[]')
  from (select s.*, i.id as work_id from public.testimonials s left join public.portfolio_items i on i.id = s.portfolio_item_id and i.is_published where s.is_published order by s.published_at desc limit 36) t;
$$;

-- Visitors per page per day. One visitor counts once per page per day; the daily code that tells visitors apart is deleted the next day.
create table public.site_visits (
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  day date not null,
  path text not null check (path ~ '^(\*|/[a-z0-9/-]{0,90}|klik/[a-z0-9-]{1,80})$'),
  visitors integer not null default 0 check (visitors >= 0),
  primary key (workspace_id, day, path)
);
create table private.site_visit_seen (
  day date not null,
  path text not null,
  visitor text not null check (char_length(visitor) <= 128),
  primary key (day, path, visitor)
);
alter table public.site_visits enable row level security;
create policy owner_aal2_required on public.site_visits as restrictive for all to authenticated
  using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy site_visits_owner_read on public.site_visits for select to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'));
revoke all on table public.site_visits from public, anon, authenticated, service_role;
revoke all on table private.site_visit_seen from public, anon, authenticated, service_role;
grant select on table public.site_visits to authenticated;

create function public.record_site_visit(p_path text, p_visitor text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid; v_count integer; v_day date := (now() at time zone 'Asia/Jakarta')::date; v_path text; v_new integer;
begin
  if coalesce(trim(p_visitor), '') = '' or coalesce(p_path, '') !~ '^(/[a-z0-9/-]{0,90}|klik/[a-z0-9-]{1,80})$' then raise exception 'Invalid visit.' using errcode = '22023'; end if;
  select count(distinct workspace_id), min(workspace_id::text)::uuid into v_count, v_workspace from public.user_profiles where role = 'OWNER' and status = 'ACTIVE';
  if v_count <> 1 then return; end if;
  delete from private.site_visit_seen where day < v_day;
  if (select count(*) from (select 1 from private.site_visit_seen limit 20000) s) >= 20000 then return; end if;
  -- '*' is the whole site: how many different visitors came that day.
  foreach v_path in array array[p_path, '*'] loop
    insert into private.site_visit_seen (day, path, visitor) values (v_day, v_path, p_visitor) on conflict do nothing;
    get diagnostics v_new = row_count;
    if v_new = 1 then
      insert into public.site_visits (workspace_id, day, path, visitors) values (v_workspace, v_day, v_path, 1)
      on conflict (workspace_id, day, path) do update set visitors = public.site_visits.visitors + 1;
    end if;
  end loop;
end;
$$;
revoke all on function public.record_site_visit(text, text) from public, anon, authenticated, service_role;
grant execute on function public.record_site_visit(text, text) to service_role;
