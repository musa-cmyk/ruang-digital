-- RUANG DIGITAL — Free demos (OWNER, 31 December 2026)
-- Anyone may see a website model with the name of their own business in it, or ask for one made for them. Three per person in thirty days,
-- as many people as come. A demo stays open for three months.

create table public.demos (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  number integer not null,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  submission_id uuid not null unique,
  kind text not null check (kind in ('AUTO', 'CUSTOM')),
  status text not null check (status in ('WAITING', 'READY', 'CLOSED')),
  model text null check (model ~ '^[A-Z]-[0-9]{1,3}$'),
  business text not null check (char_length(business) between 2 and 28),
  town text not null check (char_length(town) between 2 and 28),
  headline text null check (char_length(headline) between 2 and 60),
  phone text not null check (phone ~ '^[+]?[0-9]{8,16}$'),
  email text not null check (char_length(email) <= 200 and email ~ '^[^@[:space:]<>]+@[^@[:space:]<>]+[.][^@[:space:]<>]+$'),
  story text null check (char_length(story) <= 2000),
  refs text null check (char_length(refs) <= 600),
  page text null check (char_length(page) between 200 and 1500000),
  may_show boolean not null default false,
  shown_as text null check (char_length(shown_as) between 2 and 28),
  choice text null check (choice in ('FREE', 'PAID')),
  chosen_at timestamptz null,
  handled_at timestamptz null,
  visits integer not null default 0,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  ready_at timestamptz null,
  expires_at timestamptz null,
  constraint demos_number unique (workspace_id, number),
  constraint demos_automatic check (kind = 'CUSTOM' or (model is not null and page is null)),
  constraint demos_ready check (status <> 'READY' or (expires_at is not null and (model is not null or page is not null)))
);
comment on column public.demos.page is 'A whole page made by hand for this client. Without one, the model is filled in by the site.';
comment on column public.demos.handled_at is 'The OWNER has contacted the one who liked his demo.';
comment on column public.demos.shown_as is 'The name used in the public row of demos. Null: not shown.';
create index demos_recent on public.demos (workspace_id, created_at desc);
create index demos_email on public.demos (email, created_at desc);
create index demos_phone on public.demos (phone, created_at desc);

alter table public.demos enable row level security;
create policy owner_aal2_required on public.demos as restrictive for all to authenticated using ((select private.has_owner_aal2())) with check ((select private.has_owner_aal2()));
create policy demos_owner on public.demos for select to authenticated using (workspace_id in (select up.workspace_id from public.user_profiles up where up.auth_user_id = (select auth.uid()) and up.role = 'OWNER' and up.status = 'ACTIVE'));
revoke all on table public.demos from public, anon, authenticated, service_role;
grant select on table public.demos to authenticated;

-- For the site's server only -------------------------------------------------
create function public.create_demo(p_submission uuid, p_kind text, p_model text, p_business text, p_town text, p_headline text, p_phone text, p_email text, p_story text, p_refs text, p_may_show boolean, p_ip_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.demos; v_workspace uuid; v_count integer; v_first timestamptz; v_email text := lower(trim(p_email));
begin
  if p_submission is null or coalesce(trim(p_ip_hash), '') = '' or p_kind is null then raise exception 'Invalid demo.' using errcode = '22023'; end if;
  if p_kind = 'CUSTOM' and char_length(coalesce(trim(p_story), '')) < 20 then raise exception 'A story is needed.' using errcode = '22023'; end if;
  select count(distinct workspace_id), min(workspace_id::text)::uuid into v_count, v_workspace from public.user_profiles where role = 'OWNER' and status = 'ACTIVE';
  if v_count <> 1 then raise exception 'Workspace is not ready.' using errcode = '55000'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('demos:' || v_workspace::text, 0));
  select * into v from public.demos where submission_id = p_submission;
  if v.id is not null then return jsonb_build_object('status', 'OK', 'token', v.token, 'number', v.number, 'is_new', false); end if;
  -- The same person: the same address or the same number.
  select count(*), min(d.created_at) into v_count, v_first from (select x.created_at from public.demos x where x.workspace_id = v_workspace and (x.email = v_email or x.phone = p_phone) and x.created_at > now() - interval '30 days' order by x.created_at desc limit 3) d;
  if v_count >= 3 then return jsonb_build_object('status', 'LIMIT', 'again', v_first + interval '30 days'); end if;
  if (select count(*) filter (where ip_hash = p_ip_hash) >= 20 or count(*) >= 400 from public.demos where workspace_id = v_workspace and created_at > now() - interval '1 day') then return jsonb_build_object('status', 'RATE_LIMITED'); end if;
  -- Names and numbers of people who never came back are not kept.
  delete from public.demos where shown_as is null and choice is null and expires_at < now() - interval '30 days';
  insert into public.demos (workspace_id, number, submission_id, kind, status, model, business, town, headline, phone, email, story, refs, may_show, ip_hash, ready_at, expires_at)
  values (v_workspace, (select coalesce(max(number), 0) + 1 from public.demos where workspace_id = v_workspace), p_submission, p_kind, case p_kind when 'AUTO' then 'READY' else 'WAITING' end, nullif(p_model, ''), trim(p_business), trim(p_town), nullif(trim(p_headline), ''), p_phone, v_email,
    case p_kind when 'CUSTOM' then trim(p_story) end, case p_kind when 'CUSTOM' then nullif(trim(p_refs), '') end, coalesce(p_may_show, false), p_ip_hash, case p_kind when 'AUTO' then now() end, case p_kind when 'AUTO' then now() + interval '3 months' end) returning * into v;
  return jsonb_build_object('status', 'OK', 'token', v.token, 'number', v.number, 'is_new', true);
end;
$$;

-- What the private page needs. An ended demo says so and gives nothing else.
create function public.get_demo(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when d.status = 'WAITING' then jsonb_build_object('state', 'WAITING', 'business', d.business, 'number', d.number, 'files', private.order_files(d.id))
    when d.status = 'CLOSED' or d.expires_at <= now() then jsonb_build_object('state', 'ENDED', 'business', d.business, 'model', d.model)
    else jsonb_build_object('state', 'READY', 'business', d.business, 'number', d.number, 'kind', d.kind, 'model', d.model, 'has_page', d.page is not null, 'town', d.town, 'headline', d.headline, 'phone', d.phone, 'until', d.expires_at, 'choice', d.choice) end
  from public.demos d where d.token = p_token;
$$;
create function public.get_demo_page(p_token text) returns text
language sql stable security definer set search_path = '' as $$ select d.page from public.demos d where d.token = p_token and d.status = 'READY' and d.expires_at > now(); $$;
create function public.count_demo_visit(p_token text) returns void
language sql security definer set search_path = '' as $$ update public.demos set visits = visits + 1 where token = p_token and status = 'READY' and expires_at > now(); $$;

-- The client likes it. NEW only the first time, or when he changes his mind.
create function public.choose_demo(p_token text, p_choice text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.demos;
begin
  if p_choice is null or p_choice not in ('FREE', 'PAID') then raise exception 'Invalid choice.' using errcode = '22023'; end if;
  select * into v from public.demos where token = p_token for update;
  if v.id is null or v.status <> 'READY' or v.expires_at <= now() then return null; end if;
  if v.choice is distinct from p_choice then update public.demos set choice = p_choice, chosen_at = now(), handled_at = null where id = v.id; end if;
  return jsonb_build_object('is_new', v.choice is distinct from p_choice, 'business', v.business, 'model', v.model, 'number', v.number);
end;
$$;

-- Where a picture for a demo made by hand may go. The same closed place and ceiling as the files of an order.
create function public.get_demo_upload(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v public.demos; v_total bigint := 0;
begin
  select * into v from public.demos where token = p_token;
  if v.id is null then return null; end if;
  if v.kind <> 'CUSTOM' or v.status <> 'WAITING' then return jsonb_build_object('folder', v.id, 'state', 'CLOSED'); end if;
  if to_regclass('storage.objects') is not null then
    execute $q$select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o where o.bucket_id = 'berkas-klien'$q$ into v_total;
  end if;
  return jsonb_build_object('folder', v.id, 'state', case when jsonb_array_length(private.order_files(v.id)) >= 5 or v_total > 400000000 then 'FULL' else 'OPEN' end);
end;
$$;

create function public.line_up_demo_mail(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v public.demos; v_to text; v_id uuid;
begin
  select * into v from public.demos where token = p_token;
  if v.id is null or not exists (select 1 from private.mail_accounts a where a.workspace_id = v.workspace_id) then return null; end if;
  v_to := private.mail_to(v.workspace_id, 'DEMO', v.id);
  if v_to is null then return null; end if;
  insert into public.client_mails (workspace_id, kind, ref_id, to_email) values (v.workspace_id, 'DEMO', v.id, v_to) on conflict (kind, ref_id) do nothing returning id into v_id;
  return v_id;
end;
$$;

-- The public row: no number, no address, no secret link.
create function public.get_shown_demos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'name', d.shown_as, 'model', d.model, 'town', d.town, 'headline', d.headline, 'has_page', d.page is not null, 'own_name', d.shown_as = d.business) order by d.created_at desc), '[]')
  from (select * from public.demos where shown_as is not null and status <> 'WAITING' order by created_at desc limit 60) d;
$$;
create function public.get_shown_demo_page(p_id uuid) returns text
language sql stable security definer set search_path = '' as $$ select d.page from public.demos d where d.id = p_id and d.shown_as is not null and d.may_show; $$;

-- For the OWNER ----------------------------------------------------------------
create function public.set_demo(p_id uuid, p_action text) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.demos; v_workspace uuid := private.require_owner_workspace();
begin
  select * into v from public.demos where id = p_id and workspace_id = v_workspace for update;
  if v.id is null then return 'UNKNOWN'; end if;
  if p_action = 'EXTEND' then
    if v.model is null and v.page is null then return 'EMPTY'; end if;
    update public.demos set status = 'READY', ready_at = coalesce(ready_at, now()), expires_at = greatest(now(), coalesce(expires_at, now())) + interval '3 months' where id = v.id;
  elsif p_action = 'CLOSE' then update public.demos set status = 'CLOSED', expires_at = least(coalesce(expires_at, now()), now()) where id = v.id;
  elsif p_action = 'HANDLED' then update public.demos set handled_at = now() where id = v.id;
  else raise exception 'Invalid action.' using errcode = '22023'; end if;
  return 'OK';
end;
$$;
-- A demo made by hand is ready: a model filled in, or a whole page.
create function public.finish_demo(p_id uuid, p_model text, p_page text) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.demos; v_workspace uuid := private.require_owner_workspace();
begin
  select * into v from public.demos where id = p_id and workspace_id = v_workspace for update;
  if v.id is null then return 'UNKNOWN'; end if;
  if v.kind <> 'CUSTOM' then return 'AUTOMATIC'; end if;
  if nullif(p_model, '') is null and nullif(p_page, '') is null then return 'EMPTY'; end if;
  update public.demos set model = nullif(p_model, ''), page = nullif(p_page, ''), status = 'READY', ready_at = now(), expires_at = now() + interval '3 months' where id = v.id;
  return 'OK';
end;
$$;
-- Null takes it off the public row. The real name, and a page made by hand, only with the client's permission.
create function public.show_demo(p_id uuid, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.demos; v_workspace uuid := private.require_owner_workspace();
begin
  select * into v from public.demos where id = p_id and workspace_id = v_workspace for update;
  if v.id is null then return 'UNKNOWN'; end if;
  if p_name is not null then
    if v.status = 'WAITING' then return 'EMPTY'; end if;
    if not v.may_show and (v.page is not null or lower(trim(p_name)) = lower(v.business)) then return 'NO_PERMISSION'; end if;
  end if;
  update public.demos set shown_as = nullif(trim(p_name), '') where id = v.id;
  return 'OK';
end;
$$;
create function public.delete_demo(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_id uuid;
begin
  delete from public.demos where id = p_id and workspace_id = v_workspace returning id into v_id;
  if v_id is null then return 'UNKNOWN'; end if;
  delete from public.client_mails where kind = 'DEMO' and ref_id = v_id;
  return 'OK';
end;
$$;

-- The link travels by email too --------------------------------------------------
alter table public.client_mails drop constraint client_mails_kind_check, add constraint client_mails_kind_check check (kind in ('ORDER', 'RECEIPT', 'BILL', 'PAID', 'PURCHASE', 'DEMO', 'TEST'));
create or replace function private.mail_to(p_workspace uuid, p_kind text, p_ref uuid) returns text
language sql stable set search_path = '' as $$
  select case p_kind
    when 'ORDER' then (select nullif(trim(r.sender_email), '') from public.inbound_requests r where r.id = p_ref and r.workspace_id = p_workspace and exists (select 1 from public.briefs b where b.inbound_request_id = r.id))
    when 'RECEIPT' then (select nullif(trim(c.email), '') from public.project_receipts t join public.projects j on j.id = t.project_id join public.clients c on c.id = j.client_id where t.id = p_ref and t.workspace_id = p_workspace)
    when 'BILL' then (select nullif(trim(o.client_email), '') from public.invoice_overview o where o.id = p_ref and o.workspace_id = p_workspace and o.status = 'ISSUED' and o.balance > 0 and private.invoice_sheet(o.id)->'project' <> 'null')
    when 'PAID' then (select nullif(trim(o.client_email), '') from public.invoice_overview o where o.id = p_ref and o.workspace_id = p_workspace and o.status = 'ISSUED' and o.balance <= 0 and private.invoice_sheet(o.id)->'project' <> 'null')
    when 'DEMO' then (select d.email from public.demos d where d.id = p_ref and d.workspace_id = p_workspace and d.status = 'READY' and d.expires_at > now())
    when 'PURCHASE' then (select u.buyer_email from public.purchases u where u.id = p_ref and u.workspace_id = p_workspace and u.status = 'PAID')
  end;
$$;
create or replace function public.take_client_mail(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.client_mails; v_data jsonb;
begin
  select * into m from public.client_mails where id = p_id for update;
  if m.id is null or m.status <> 'PENDING' or m.taken_at > now() - interval '2 minutes' then return null; end if;
  update public.client_mails set taken_at = now() where id = m.id;
  v_data := case m.kind
    when 'ORDER' then (select jsonb_build_object('client', r.sender_name, 'about', b.title, 'number', b.number, 'at', r.created_at, 'token', r.tracking_token) from public.inbound_requests r join public.briefs b on b.inbound_request_id = r.id where r.id = m.ref_id order by b.created_at limit 1)
    when 'RECEIPT' then (select jsonb_build_object('number', t.receipt_number, 'practice', t.is_practice, 'issued_at', t.issued_at, 'sheet', t.sheet, 'client', jsonb_build_object('name', c.name, 'phone', c.phone, 'email', c.email, 'address', c.address))
      from public.project_receipts t join public.projects j on j.id = t.project_id join public.clients c on c.id = j.client_id where t.id = m.ref_id)
    when 'PURCHASE' then (select jsonb_build_object('client', u.buyer_name, 'title', u.title, 'token', u.token, 'amount', u.amount, 'way', u.method, 'invoice_token', i.public_token) from public.purchases u left join public.invoices i on i.id = u.invoice_id and i.status = 'ISSUED' where u.id = m.ref_id)
    when 'DEMO' then (select jsonb_build_object('business', d.business, 'model', d.model, 'custom', d.kind = 'CUSTOM', 'token', d.token, 'until', d.expires_at) from public.demos d where d.id = m.ref_id)
    when 'TEST' then '{}'::jsonb
    else (select jsonb_build_object('invoice_token', i.public_token) from public.invoices i where i.id = m.ref_id) end;
  return jsonb_build_object('kind', m.kind, 'to', m.to_email, 'data', v_data,
    'account', (select jsonb_build_object('address', a.address, 'secret', a.secret) from private.mail_accounts a where a.workspace_id = m.workspace_id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email, 'tax_id', b.tax_id) from public.business_profiles b where b.workspace_id = m.workspace_id));
end;
$$;

revoke all on function public.create_demo(uuid, text, text, text, text, text, text, text, text, text, boolean, text), public.get_demo(text), public.get_demo_page(text), public.count_demo_visit(text), public.choose_demo(text, text), public.get_demo_upload(text), public.line_up_demo_mail(text), public.get_shown_demos(), public.get_shown_demo_page(uuid),
  public.set_demo(uuid, text), public.finish_demo(uuid, text, text), public.show_demo(uuid, text), public.delete_demo(uuid) from public, anon, authenticated, service_role;
grant execute on function public.create_demo(uuid, text, text, text, text, text, text, text, text, text, boolean, text), public.get_demo(text), public.get_demo_page(text), public.count_demo_visit(text), public.choose_demo(text, text), public.get_demo_upload(text), public.line_up_demo_mail(text), public.get_shown_demos(), public.get_shown_demo_page(uuid) to service_role;
grant execute on function public.set_demo(uuid, text), public.finish_demo(uuid, text, text), public.show_demo(uuid, text), public.delete_demo(uuid) to authenticated;

-- Our own copy of every outside photo in the models, for the day the photo site does not answer.
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('foto-model', 'foto-model', true, 2097152, array['image/webp', 'image/jpeg', 'image/avif']) on conflict (id) do nothing;
end;
$$;
