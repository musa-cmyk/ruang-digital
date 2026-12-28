-- RUANG DIGITAL — A client follows an order through one secret link, from the form to the finished project.

alter table public.inbound_requests add column tracking_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
alter table public.projects
  add column tracking_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  add column inbound_request_id uuid null references public.inbound_requests(id) on delete set null,
  add column client_note text null check (char_length(client_note) <= 500),
  add column client_note_at timestamptz null;
create unique index projects_one_per_request on public.projects (inbound_request_id) where inbound_request_id is not null;
comment on column public.projects.client_note is 'Shown to the client on the tracking page. status_note stays internal.';
grant update (client_note, inbound_request_id) on public.projects to authenticated;

-- A new project finds the request it came from: through its quotation, or when exactly one request belongs to this client.
create function private.connect_project_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_request uuid; v_count integer;
begin
  if tg_op = 'UPDATE' then
    if new.client_note is distinct from old.client_note then new.client_note := nullif(trim(new.client_note), ''); new.client_note_at := case when new.client_note is null then null else now() end; end if;
    if new.inbound_request_id is distinct from old.inbound_request_id and new.inbound_request_id is not null
      and not exists (select 1 from public.inbound_requests r where r.id = new.inbound_request_id and r.workspace_id = new.workspace_id) then
      raise exception 'Request not found.' using errcode = 'P0001';
    end if;
    return new;
  end if;
  if new.inbound_request_id is not null then return new; end if;
  select l.inbound_request_id into v_request from public.quotation_versions v join public.quotations q on q.id = v.quotation_id join public.leads l on l.id = q.lead_id where v.id = new.quotation_version_id;
  if v_request is null then
    select count(*), min(r.id::text)::uuid into v_count, v_request from public.inbound_requests r
    where r.workspace_id = new.workspace_id and r.status not in ('REJECTED', 'ARCHIVED')
      and (r.converted_client_id = new.client_id
        or exists (select 1 from public.leads l where l.inbound_request_id = r.id and l.client_id = new.client_id)
        or exists (select 1 from public.briefs b where b.inbound_request_id = r.id and b.client_id = new.client_id))
      and not exists (select 1 from public.projects p where p.inbound_request_id = r.id);
    if v_count <> 1 then v_request := null; end if;
  end if;
  if not exists (select 1 from public.projects p where p.inbound_request_id = v_request) then new.inbound_request_id := v_request; end if;
  return new;
end;
$$;
create trigger trg_projects_connect before insert or update on public.projects for each row execute function private.connect_project_request();

-- Only what the client may know: no names, phone numbers, stories, tasks or internal notes.
create function public.get_public_order(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_request public.inbound_requests%rowtype; v_project public.projects%rowtype; v_quotation uuid; v_quote jsonb; v_bills jsonb; v_work jsonb;
begin
  select * into v_project from public.projects where tracking_token = p_token;
  if v_project.id is null then
    select * into v_request from public.inbound_requests where tracking_token = p_token;
    if v_request.id is null then return null; end if;
    select * into v_project from public.projects where inbound_request_id = v_request.id;
  elsif v_project.inbound_request_id is not null then
    select * into v_request from public.inbound_requests where id = v_project.inbound_request_id;
  end if;

  select q.id into v_quotation from public.quotation_versions v join public.quotations q on q.id = v.quotation_id where v.id = v_project.quotation_version_id and not q.is_practice;
  if v_quotation is null and v_request.id is not null then
    select q.id into v_quotation from public.quotations q join public.leads l on l.id = q.lead_id
    where l.inbound_request_id = v_request.id and not q.is_practice and exists (select 1 from public.quotation_versions v where v.quotation_id = q.id and v.status <> 'DRAFT')
    order by q.created_at desc limit 1;
  end if;
  if v_quotation is not null then
    select jsonb_build_object('number', q.quotation_number, 'state', private.quotation_link_state(v), 'token', v.public_token) into v_quote
    from public.quotation_versions v join public.quotations q on q.id = v.quotation_id where v.quotation_id = v_quotation and v.status <> 'DRAFT' order by v.version_number desc limit 1;
    select jsonb_agg(jsonb_build_object('number', i.invoice_number, 'paid', i.balance <= 0, 'due_date', i.due_date, 'token', i.public_token) order by i.issued_at) into v_bills
    from public.invoice_overview i join public.quotation_versions v on v.id = i.quotation_version_id where v.quotation_id = v_quotation and i.status = 'ISSUED' and not i.is_practice;
  end if;
  if v_project.id is not null then
    select jsonb_build_object('name', v_project.name, 'status', v_project.status, 'status_at', v_project.status_changed_at, 'note', v_project.client_note, 'note_at', v_project.client_note_at,
      'start_date', v_project.start_date, 'deadline', v_project.deadline, 'progress', (select o.progress from public.project_overview o where o.id = v_project.id),
      'stages', (select coalesce(jsonb_agg(jsonb_build_object('name', m.name, 'progress', case when t.total > 0 then floor(100.0 * t.done / t.total)::int when m.is_done then 100 else 0 end) order by m.sort_order, m.created_at), '[]')
        from public.milestones m cross join lateral (select count(*) as total, count(*) filter (where k.status = 'DONE') as done from public.tasks k where k.milestone_id = m.id and k.status <> 'CANCELLED') t where m.project_id = v_project.id)) into v_work;
  end if;
  return jsonb_build_object(
    'step', case when v_project.status = 'COMPLETED' then 'DONE' when v_project.status = 'CANCELLED' then 'CLOSED' when v_project.id is not null then 'WORK' when v_quote is not null then 'QUOTE'
      when v_request.status in ('REJECTED', 'ARCHIVED') then 'CLOSED' when v_request.status = 'NEW' then 'SENT' else 'TALK' end,
    'sent_at', v_request.created_at, 'service', v_request.raw_payload->>'service_interest', 'quotation', v_quote, 'invoices', coalesce(v_bills, '[]'), 'project', v_work);
end;
$$;

-- The visitor who just sent the form gets the link back; only the submission number made in that browser opens it.
create function public.get_request_tracking(p_submission_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select r.tracking_token from public.inbound_requests r where r.source = 'WEBSITE' and r.raw_payload->>'submission_id' = p_submission_id::text and r.created_at > now() - interval '1 day' limit 1;
$$;

revoke all on function private.connect_project_request(), public.get_public_order(text), public.get_request_tracking(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_public_order(text), public.get_request_tracking(uuid) to service_role;
