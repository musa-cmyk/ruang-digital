-- RUANG DIGITAL — Portfolio shown on the public website (MASTER_PRD §29)
-- Nothing becomes public without a picture and the recorded permission of the work's owner.

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  project_id uuid null unique references public.projects(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 100),
  category text not null check (category in ('website', 'kasir', 'sekolah', 'template')),
  summary text not null check (char_length(trim(summary)) between 1 and 400),
  live_url text null check (live_url ~ '^https://[^\s]+$' and char_length(live_url) <= 300),
  image_path text null check (image_path ~ '^[0-9a-f-]{36}\.(webp|jpg|png)$'),
  client_allowed boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portfolio_ready_to_publish check (not is_published or (client_allowed and image_path is not null))
);
create index idx_portfolio_workspace on public.portfolio_items (workspace_id, created_at desc);

create function private.track_portfolio() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_before boolean := case when tg_op = 'INSERT' then false else old.is_published end; v_after boolean := case when tg_op = 'DELETE' then false else new.is_published end;
begin
  if v_before <> v_after then
    insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
    values (coalesce(new.workspace_id, old.workspace_id), (select auth.uid()), case when v_after then 'PUBLISH' else 'UNPUBLISH' end, 'portfolio_items', coalesce(new.id, old.id),
      jsonb_build_object('is_published', v_before), jsonb_build_object('is_published', v_after, 'title', coalesce(new.title, old.title)));
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.updated_at := now();
  if v_after and not v_before then new.published_at := now(); end if;
  return new;
end;
$$;
create trigger trg_portfolio_track before insert or update or delete on public.portfolio_items for each row execute function private.track_portfolio();

alter table public.portfolio_items enable row level security;
create policy owner_aal2_required on public.portfolio_items as restrictive for all to authenticated
  using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy portfolio_owner_all on public.portfolio_items for all to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'))
  with check (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE')
    and (project_id is null or exists (select 1 from public.projects p where p.id = project_id)));
revoke all on table public.portfolio_items from public, anon, authenticated, service_role;
grant select, delete on table public.portfolio_items to authenticated;
grant insert (workspace_id, project_id, title, category, summary, live_url, image_path, client_allowed) on public.portfolio_items to authenticated;
grant update (title, category, summary, live_url, image_path, client_allowed, is_published) on public.portfolio_items to authenticated;

-- The website server reads only what visitors may see: no client, project or workspace identifiers.
create function public.get_public_portfolio() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'category', i.category, 'summary', i.summary, 'live_url', i.live_url, 'image_path', i.image_path) order by i.published_at desc), '[]')
  from (select * from public.portfolio_items where is_published order by published_at desc limit 24) i;
$$;
revoke all on function private.track_portfolio(), public.get_public_portfolio() from public, anon, authenticated, service_role;
grant execute on function public.get_public_portfolio() to service_role;

-- Pictures live in a public bucket; only the OWNER with MFA may add or remove them.
-- Skipped where Supabase Storage is absent, such as the isolated database tests.
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('portfolio', 'portfolio', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
  on conflict (id) do nothing;
  execute $p$create policy portfolio_images_select on storage.objects for select to authenticated using (bucket_id = 'portfolio' and (select private.has_owner_aal2()))$p$;
  execute $p$create policy portfolio_images_insert on storage.objects for insert to authenticated with check (bucket_id = 'portfolio' and (select private.has_owner_aal2()))$p$;
  execute $p$create policy portfolio_images_delete on storage.objects for delete to authenticated using (bucket_id = 'portfolio' and (select private.has_owner_aal2()))$p$;
end;
$$;
