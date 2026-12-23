-- RUANG DIGITAL — Projects, milestones and tasks (MASTER_PRD §19, §20)
-- Progress and lateness are always calculated, never typed. Closed projects are read-only until reopened.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  client_id uuid not null references public.clients(id) on delete restrict,
  quotation_version_id uuid null references public.quotation_versions(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 150),
  description text null check (char_length(description) <= 4000),
  status text not null default 'PLANNED' check (status in ('PLANNED', 'IN_PROGRESS', 'WAITING_CLIENT', 'BLOCKED', 'REVIEW', 'REVISION', 'READY_TO_DEPLOY', 'DEPLOYED', 'HANDOVER', 'COMPLETED', 'ON_HOLD', 'CANCELLED')),
  status_note text null check (char_length(status_note) <= 500),
  status_changed_at timestamptz not null default now(),
  start_date date null,
  deadline date null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null references auth.users(id) on delete set null,
  constraint projects_dates check (deadline >= start_date),
  constraint projects_note_required check (status not in ('WAITING_CLIENT', 'BLOCKED', 'ON_HOLD', 'CANCELLED') or char_length(trim(coalesce(status_note, ''))) >= 3)
);
create index idx_projects_workspace on public.projects (workspace_id, created_at desc);
create index idx_projects_client on public.projects (client_id);
create index idx_projects_quotation_version on public.projects (quotation_version_id) where quotation_version_id is not null;
create index idx_projects_created_by on public.projects (created_by);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 100),
  weight smallint not null default 1 check (weight between 1 and 100),
  is_done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint milestones_project_key unique (id, project_id)
);
comment on column public.milestones.weight is 'Relative size. The share of a project is weight / sum of weights, so shares always total 100%.';
comment on column public.milestones.is_done is 'Only counts while the milestone has no active tasks.';
create index idx_milestones_project on public.milestones (project_id, sort_order);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  milestone_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 300),
  status text not null default 'TODO' check (status in ('TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE', 'CANCELLED')),
  priority text not null default 'NORMAL' check (priority in ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
  due_date date null,
  blocker_reason text null check (char_length(blocker_reason) <= 500),
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  constraint tasks_milestone_same_project foreign key (milestone_id, project_id) references public.milestones(id, project_id) on delete restrict,
  constraint tasks_blocker_reason check (status <> 'BLOCKED' or char_length(trim(coalesce(blocker_reason, ''))) >= 3)
);
create index idx_tasks_milestone on public.tasks (milestone_id, project_id);
create index idx_tasks_project_open on public.tasks (project_id, due_date) where status in ('TODO', 'IN_PROGRESS', 'BLOCKED');

create view public.project_overview with (security_invoker = true) as
select p.*, c.name as client_name, coalesce(m.progress, 0) as progress, coalesce(t.open_tasks, 0) as open_tasks, coalesce(t.total_tasks, 0) as total_tasks,
  coalesce(p.status not in ('COMPLETED', 'CANCELLED') and p.deadline < (now() at time zone 'Asia/Jakarta')::date, false) as is_overdue
from public.projects p
join public.clients c on c.id = p.client_id
left join lateral (
  select floor(100 * sum(s.weight * s.done) / sum(s.weight))::int as progress from (
    select ms.weight, case when count(k.id) > 0 then count(k.id) filter (where k.status = 'DONE')::numeric / count(k.id) else ms.is_done::int end as done
    from public.milestones ms left join public.tasks k on k.milestone_id = ms.id and k.status <> 'CANCELLED'
    where ms.project_id = p.id group by ms.id
  ) s
) m on true
left join lateral (
  select count(*) filter (where k.status in ('TODO', 'IN_PROGRESS', 'BLOCKED'))::int as open_tasks, count(*) filter (where k.status <> 'CANCELLED')::int as total_tasks
  from public.tasks k where k.project_id = p.id
) t on true;

-- Work inside a closed project cannot change; completion time follows the status.
create function private.guard_project_work() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_project uuid := coalesce(new.project_id, old.project_id); v_status text;
begin
  if tg_op = 'UPDATE' and new.project_id <> old.project_id then raise exception 'Work cannot move to another project.' using errcode = 'P0001'; end if;
  select status into v_status from public.projects where id = v_project for share;
  if v_status in ('COMPLETED', 'CANCELLED') then raise exception 'Project is closed.' using errcode = 'P0001'; end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_table_name = 'tasks' then
    new.completed_at := case when new.status <> 'DONE' then null when tg_op = 'UPDATE' and old.status = 'DONE' then old.completed_at else now() end;
    if new.status <> 'BLOCKED' then new.blocker_reason := null; end if;
  end if;
  return new;
end;
$$;
create trigger trg_milestones_guard before insert or update or delete on public.milestones for each row execute function private.guard_project_work();
create trigger trg_tasks_guard before insert or update or delete on public.tasks for each row execute function private.guard_project_work();

create function private.track_project_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if old.status in ('COMPLETED', 'CANCELLED') and new.status = old.status then raise exception 'Project is closed.' using errcode = 'P0001'; end if;
    new.updated_at := now();
    if (new.status, new.status_note, new.deadline) is not distinct from (old.status, old.status_note, old.deadline) then return new; end if;
  end if;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (new.workspace_id, (select auth.uid()), case when tg_op = 'INSERT' then 'CREATE' when new.status <> old.status then 'STATUS_CHANGE' else 'UPDATE' end, 'projects', new.id,
    case when tg_op = 'UPDATE' then jsonb_build_object('status', old.status, 'note', old.status_note, 'deadline', old.deadline) end,
    jsonb_build_object('status', new.status, 'note', new.status_note, 'deadline', new.deadline));
  return new;
end;
$$;
create trigger trg_projects_track before insert or update on public.projects for each row execute function private.track_project_change();

-- Creates the project together with its stages, so a project never exists without a way to measure it.
create function public.create_project(p_client_id uuid, p_quotation_version_id uuid, p_name text, p_description text, p_start_date date, p_deadline date, p_milestones text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_client uuid := p_client_id; v_id uuid;
begin
  if p_quotation_version_id is not null then
    select q.client_id into v_client from public.quotation_versions v join public.quotations q on q.id = v.quotation_id
    where v.id = p_quotation_version_id and q.workspace_id = v_workspace and v.status in ('ISSUED', 'SENT', 'NEGOTIATION', 'ACCEPTED');
    if not found then raise exception 'Issued quotation not found.' using errcode = 'P0001'; end if;
    if v_client is distinct from p_client_id then raise exception 'Client does not match the quotation.' using errcode = 'P0001'; end if;
  end if;
  if not exists (select 1 from public.clients where id = v_client and workspace_id = v_workspace and status = 'ACTIVE') then raise exception 'Active client not found.' using errcode = 'P0001'; end if;
  if coalesce(cardinality(p_milestones), 0) not between 1 and 20 then raise exception 'Project needs between 1 and 20 stages.' using errcode = 'P0001'; end if;
  insert into public.projects (workspace_id, client_id, quotation_version_id, name, description, start_date, deadline, created_by)
  values (v_workspace, v_client, p_quotation_version_id, trim(p_name), nullif(trim(p_description), ''), p_start_date, p_deadline, (select auth.uid())) returning id into v_id;
  insert into public.milestones (project_id, name, sort_order) select v_id, trim(name), position from unnest(p_milestones) with ordinality as t(name, position);
  return v_id;
end;
$$;

create function public.set_project_status(p_project_id uuid, p_status text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_project public.projects%rowtype; v_note text := nullif(trim(p_note), '');
begin
  select * into v_project from public.projects where id = p_project_id and workspace_id = v_workspace for update;
  if not found then raise exception 'Project not found.' using errcode = 'P0001'; end if;
  if v_project.status = p_status and v_project.status_note is not distinct from v_note then return; end if;
  if (v_project.status in ('COMPLETED', 'CANCELLED') or p_status in ('WAITING_CLIENT', 'BLOCKED', 'ON_HOLD', 'CANCELLED')) and char_length(coalesce(v_note, '')) < 3 then
    raise exception 'A reason is required.' using errcode = 'P0001';
  end if;
  if p_status = 'COMPLETED' and (select progress from public.project_overview where id = p_project_id) < 100 then
    raise exception 'Finish all work before completing the project.' using errcode = 'P0001';
  end if;
  update public.projects set status = p_status, status_note = v_note, status_changed_at = case when status = p_status then status_changed_at else now() end where id = p_project_id;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['projects', 'milestones', 'tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy owner_aal2_required on public.%I as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()))', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select on table public.%I to authenticated', t);
  end loop;
  foreach t in array array['milestones', 'tasks'] loop
    execute format('create policy %I on public.%I for all to authenticated using (exists (select 1 from public.projects p where p.id = project_id)) with check (exists (select 1 from public.projects p where p.id = project_id))', t || '_owner_all', t);
    execute format('grant delete on table public.%I to authenticated', t);
  end loop;
end;
$$;
create policy projects_owner_select on public.projects for select to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'));
create policy projects_owner_update on public.projects for update to authenticated
  using (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'))
  with check (workspace_id in (select workspace_id from public.user_profiles where auth_user_id = (select auth.uid()) and role = 'OWNER' and status = 'ACTIVE'));
-- Column grants: status, client and history fields only change through the functions above.
grant update (name, description, start_date, deadline) on public.projects to authenticated;
grant insert (project_id, name, weight, sort_order), update (name, weight, is_done, sort_order) on public.milestones to authenticated;
grant insert (project_id, milestone_id, title, status, priority, due_date, blocker_reason), update (milestone_id, title, status, priority, due_date, blocker_reason) on public.tasks to authenticated;

revoke all on public.project_overview from public, anon, authenticated, service_role;
grant select on public.project_overview to authenticated;
revoke all on function private.guard_project_work(), private.track_project_change() from public, anon, authenticated, service_role;
revoke all on function public.create_project(uuid, uuid, text, text, date, date, text[]), public.set_project_status(uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function public.create_project(uuid, uuid, text, text, date, date, text[]), public.set_project_status(uuid, text, text) to authenticated;
