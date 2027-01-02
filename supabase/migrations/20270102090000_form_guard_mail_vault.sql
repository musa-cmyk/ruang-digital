-- RUANG DIGITAL — A robot check on the public forms, and the Gmail app password in the vault (OWNER, 2 January 2027)
-- One visitor can no longer use up the forms for everybody, strangers' addresses get far fewer automatic emails,
-- and the password is stored encrypted.

-- ---------------------------------------------------------------------------
-- 1. Who may send a form
-- ---------------------------------------------------------------------------
create table private.form_tries (
  form text not null check (form in ('INBOUND', 'PURCHASE', 'DEMO', 'INVITATION', 'REVIEW', 'FEEDBACK')),
  submission_id uuid not null,
  network text null check (char_length(network) <= 128),
  proven boolean not null,
  created_at timestamptz not null default now(),
  primary key (form, submission_id)
);
comment on table private.form_tries is 'One row per form that was let in. proven: the robot check passed. The network code is wiped after two days.';
create index form_tries_recent on private.form_tries (form, created_at desc);
alter table private.form_tries enable row level security;
revoke all on table private.form_tries from public, anon, authenticated, service_role;

-- OK, NETWORK (this network has had its share today) or UNPROVEN (no robot check, and the small share for those is gone).
-- A browser where the check does not load still gets in, but all of those together share a few places a day, so they never take the places of others.
create function public.enter_form(p_form text, p_submission uuid, p_network text, p_proven boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare v_network integer; v_unproven integer; v_most integer;
begin
  v_most := case p_form when 'INBOUND' then 15 when 'PURCHASE' then 10 when 'DEMO' then 10 when 'INVITATION' then 6 when 'FEEDBACK' then 5 when 'REVIEW' then 3 end;
  if v_most is null or p_submission is null or p_proven is null or coalesce(trim(p_network), '') = '' then raise exception 'Invalid form.' using errcode = '22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('form_tries:' || p_form, 0));
  -- The same form sent again is not counted again.
  update private.form_tries set proven = proven or p_proven where form = p_form and submission_id = p_submission;
  if found then return 'OK'; end if;
  update private.form_tries set network = null where network is not null and created_at < now() - interval '2 days';
  delete from private.form_tries where created_at < now() - interval '90 days';
  select count(*) filter (where network = p_network), count(*) filter (where not proven) into v_network, v_unproven
    from private.form_tries where form = p_form and created_at > now() - interval '1 day';
  if v_network >= v_most then return 'NETWORK'; end if;
  if not p_proven and (v_unproven >= 10 or (select count(*) >= 3 from private.form_tries where form = p_form and not proven and network = p_network and created_at > now() - interval '1 day')) then return 'UNPROVEN'; end if;
  insert into private.form_tries (form, submission_id, network, proven) values (p_form, p_submission, p_network, p_proven);
  return 'OK';
end;
$$;

-- An email to an address that a visitor typed goes out only after the robot check, and only so many a day.
-- Gmail itself stops at about 500 a day, and invoices and receipts need that room. What the OWNER sends himself is not limited here.
create function private.may_mail_visitor(p_workspace uuid, p_form text, p_submission uuid, p_to text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from private.form_tries t where t.form = p_form and t.submission_id = p_submission and t.proven)
    and (select count(*) < 30 and count(*) filter (where lower(m.to_email) = lower(p_to)) < 3
      from public.client_mails m where m.workspace_id = p_workspace and m.kind in ('DEMO', 'ORDER') and m.created_at > now() - interval '1 day');
$$;

create or replace function public.line_up_order_mail(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v public.inbound_requests; v_to text; v_id uuid;
begin
  select * into v from public.inbound_requests where tracking_token = p_token;
  if v.id is null or not exists (select 1 from private.mail_accounts a where a.workspace_id = v.workspace_id) then return null; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('visitor_mails:' || v.workspace_id::text, 0));
  v_to := private.mail_to(v.workspace_id, 'ORDER', v.id);
  if v_to is null or not private.may_mail_visitor(v.workspace_id, 'INBOUND', (v.raw_payload->>'submission_id')::uuid, v_to) then return null; end if;
  insert into public.client_mails (workspace_id, kind, ref_id, to_email) values (v.workspace_id, 'ORDER', v.id, v_to) on conflict (kind, ref_id) do nothing returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.line_up_demo_mail(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v public.demos; v_to text; v_id uuid;
begin
  select * into v from public.demos where token = p_token;
  if v.id is null or not exists (select 1 from private.mail_accounts a where a.workspace_id = v.workspace_id) then return null; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('visitor_mails:' || v.workspace_id::text, 0));
  v_to := private.mail_to(v.workspace_id, 'DEMO', v.id);
  if v_to is null or not private.may_mail_visitor(v.workspace_id, 'DEMO', v.submission_id, v_to) then return null; end if;
  insert into public.client_mails (workspace_id, kind, ref_id, to_email) values (v.workspace_id, 'DEMO', v.id, v_to) on conflict (kind, ref_id) do nothing returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. The Gmail app password moves to the vault
-- ---------------------------------------------------------------------------
-- The old column stays, and is no longer read, until sending from the vault is proven. The next migration removes it.
alter table private.mail_accounts add column secret_id uuid null unique;
alter table private.mail_accounts alter column secret drop not null;
comment on column private.mail_accounts.secret_id is 'The app password in vault.secrets. Encrypted there; only take_client_mail reads it.';
do $$
declare a record;
begin
  for a in select workspace_id, secret from private.mail_accounts where secret_id is null and secret is not null loop
    update private.mail_accounts set secret_id = vault.create_secret(a.secret, 'gmail:' || a.workspace_id, 'Sandi aplikasi Gmail untuk email ke klien') where workspace_id = a.workspace_id;
  end loop;
end;
$$;

create or replace function public.save_mail_account(p_address text, p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_secret text := lower(regexp_replace(p_secret, '[[:space:]]', '', 'g')); v_id uuid;
begin
  if v_secret is null or v_secret !~ '^[a-z]{16}$' then raise exception 'Invalid app password.' using errcode = '23514'; end if;
  select a.secret_id into v_id from private.mail_accounts a where a.workspace_id = v_workspace for update;
  if v_id is null then v_id := vault.create_secret(v_secret, 'gmail:' || v_workspace, 'Sandi aplikasi Gmail untuk email ke klien'); else perform vault.update_secret(v_id, v_secret); end if;
  insert into private.mail_accounts (workspace_id, address, secret_id) values (v_workspace, lower(trim(p_address)), v_id)
  on conflict (workspace_id) do update set address = excluded.address, secret_id = excluded.secret_id;
end;
$$;
create or replace function public.remove_mail_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_id uuid;
begin
  delete from private.mail_accounts where workspace_id = v_workspace returning secret_id into v_id;
  if v_id is not null then delete from vault.secrets where id = v_id; end if;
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
    'account', (select jsonb_build_object('address', a.address, 'secret', s.decrypted_secret) from private.mail_accounts a join vault.decrypted_secrets s on s.id = a.secret_id where a.workspace_id = m.workspace_id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address, 'phone', coalesce(b.whatsapp_number, b.phone), 'email', b.email, 'tax_id', b.tax_id) from public.business_profiles b where b.workspace_id = m.workspace_id));
end;
$$;

revoke all on function public.enter_form(text, uuid, text, boolean), private.may_mail_visitor(uuid, text, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.enter_form(text, uuid, text, boolean) to service_role;

-- The marks against spam live two days, so they stay out of the backups, like the other marks.
create or replace function private.backup_tables() returns table (place text, listed regclass)
language sql stable set search_path = '' as $$
  select n.nspname || '.' || c.relname, c.oid::regclass
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind = 'r'
    and n.nspname || '.' || c.relname not in ('private.mail_accounts', 'private.push_keys', 'public.push_devices', 'private.box_tries', 'private.site_visit_seen', 'private.form_tries')
  order by 1;
$$;
create or replace function public.take_backup() returns json
language plpgsql stable security definer set search_path = '' set timezone = 'UTC' as $$
declare t record; v_rows text; v_count bigint; v_mark text; v_total bigint := 0; v_data text[] := '{}'; v_marks text[] := '{}';
begin
  for t in select * from private.backup_tables() loop
    execute format('select coalesce(json_agg(r order by r::text), ''[]'')::text, count(*), md5(coalesce(string_agg(r::text, '''' order by r::text), '''')) from (select to_jsonb(x) r from %s x) s', t.listed) into v_rows, v_count, v_mark;
    v_data := v_data || (to_json(t.place)::text || ':' || v_rows);
    v_marks := v_marks || (to_json(t.place)::text || ':' || json_build_object('baris', v_count, 'sidik', v_mark)::text);
    v_total := v_total + v_count;
  end loop;
  -- "selesai" comes last, so a file that was cut off is recognised.
  return ('{"aplikasi":"Ruang Digital","versi":1,"dibuat":' || to_json(now())::text || ',"baris":' || v_total
    || ',"tidak_ikut":["private.mail_accounts","private.push_keys","public.push_devices","private.box_tries","private.site_visit_seen","private.form_tries","kata sandi login"]'
    || ',"isi":{' || array_to_string(v_marks, ',') || '},"data":{' || array_to_string(v_data, ',') || '}'
    || ',"akun":' || (select coalesce(json_agg(json_build_object('id', u.id, 'email', u.email)), '[]')::text from auth.users u)
    || ',"wadah":' || (select coalesce(json_agg(to_jsonb(b)), '[]')::text from storage.buckets b)
    || ',"migrasi":' || (select coalesce(json_agg(json_build_object('version', m.version, 'name', m.name, 'statements', m.statements) order by m.version), '[]')::text from supabase_migrations.schema_migrations m)
    || ',"selesai":true}')::json;
end;
$$;
