-- RUANG DIGITAL — A client who is sure fills in the complete form; the design sheet then fills itself.

alter table public.briefs add column client_form jsonb null check (jsonb_typeof(client_form) = 'object' and char_length(client_form::text) <= 40000);
comment on column public.briefs.client_form is 'What the client sent last: service, answers, files_by, terms, sent_at. Written only by submit_order_form.';

-- The request behind a link, with its sheet. A link of a closed or running order opens no form.
create function private.order_form_place(p_token text, out request public.inbound_requests, out brief public.briefs, out state text)
language plpgsql stable security definer set search_path = '' as $$
begin
  select * into request from public.inbound_requests where tracking_token = p_token;
  if request.id is null then return; end if;
  select * into brief from public.briefs b
  where b.inbound_request_id = request.id or b.lead_id in (select l.id from public.leads l where l.inbound_request_id = request.id)
  order by (b.inbound_request_id = request.id) desc nulls last, b.number limit 1;
  state := case
    when request.status in ('REJECTED', 'ARCHIVED') then 'CLOSED'
    when exists (select 1 from public.projects p where p.inbound_request_id = request.id) or brief.status in ('OFFERED', 'DROPPED') or (brief.client_form is not null and brief.status <> 'NEW') then 'LOCKED'
    else 'OPEN' end;
end;
$$;

-- Files wait in a private bucket, in a folder named after the request. The list comes from storage itself, never from the visitor.
create function private.order_files(p_request uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_files jsonb;
begin
  if to_regclass('storage.objects') is null then return '[]'; end if;
  execute $q$select jsonb_agg(jsonb_build_object('path', o.name, 'size', coalesce((o.metadata->>'size')::bigint, 0)) order by o.created_at) from storage.objects o where o.bucket_id = 'berkas-klien' and o.name like $1 || '/%'$q$ into v_files using p_request::text;
  return coalesce(v_files, '[]');
end;
$$;

-- Only what the client wrote. Changes and doubts of the owner stay inside, and so do the name and number.
create function public.get_order_form(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v record; v_story text;
begin
  select * into v from private.order_form_place(p_token);
  if v.state is null then return null; end if;
  if (v.brief).client_form is not null then
    return jsonb_build_object('state', v.state, 'service', (v.brief).client_form->>'service', 'answers', (v.brief).client_form->'answers', 'files_by', (v.brief).client_form->>'files_by',
      'sent_at', (v.brief).client_form->>'sent_at', 'files', private.order_files((v.request).id));
  end if;
  v_story := regexp_replace((v.request).message, '^Kebutuhan: [^\n]*\n\n', '');
  return jsonb_build_object('state', v.state, 'service', (v.request).raw_payload->>'service_interest', 'files_by', null, 'sent_at', null, 'files', private.order_files((v.request).id),
    'answers', jsonb_strip_nulls(jsonb_build_object('story', case when (v.request).raw_payload ? 'sure' then null else v_story end, 'budget', (v.request).budget_range)));
end;
$$;

-- NEW the first time, UPDATED after that, SAME when nothing changed.
create function public.submit_order_form(p_token text, p_service text, p_answers jsonb, p_files_by text, p_terms text) returns text
language plpgsql security definer set search_path = '' as $$
declare v record; v_answers jsonb; v_before jsonb; v_kept jsonb; v_form jsonb; v_who text;
begin
  if p_service not in ('website', 'kasir', 'sekolah', 'template', 'lainnya') or p_files_by not in ('upload', 'whatsapp', 'none') or coalesce(p_terms, '') !~ '^\d{4}-\d{2}-\d{2}$'
    or coalesce(jsonb_typeof(p_answers), '') <> 'object' or char_length(p_answers::text) > 24000
    or exists (select 1 from jsonb_each(p_answers) a where a.key !~ '^[a-z]{2,20}$' or a.key = 'doubts' or jsonb_typeof(a.value) <> 'string' or char_length(a.value #>> '{}') > 3000)
    or char_length(trim(coalesce(p_answers->>'story', ''))) < 10 then
    raise exception 'Invalid order form.' using errcode = '22023';
  end if;
  -- One at a time per request, so a double tap never makes two sheets.
  perform 1 from public.inbound_requests where tracking_token = p_token for update;
  select * into v from private.order_form_place(p_token);
  if v.state is null then return 'UNKNOWN'; end if;
  if v.state <> 'OPEN' then return v.state; end if;
  select coalesce(jsonb_object_agg(a.key, trim(a.value #>> '{}')), '{}') into v_answers from jsonb_each(p_answers) a where trim(a.value #>> '{}') <> '';
  v_form := jsonb_build_object('service', p_service, 'answers', v_answers, 'files_by', p_files_by, 'terms', p_terms);

  if (v.brief).id is null then
    v_who := coalesce((v.request).company_name, (v.request).sender_name);
    insert into public.briefs (workspace_id, title, service, inbound_request_id, lead_id, client_id, answers, client_form)
    values ((v.request).workspace_id,
      left(case p_service when 'website' then 'Website ' when 'kasir' then 'Aplikasi kasir dan toko ' when 'sekolah' then 'Aplikasi sekolah ' when 'template' then 'Template dan produk digital ' else 'Permintaan ' end || v_who, 160),
      p_service, (v.request).id, (v.request).converted_lead_id, (v.request).converted_client_id, v_answers, v_form || jsonb_build_object('sent_at', now()));
    return 'NEW';
  end if;

  if (v.brief).client_form is not null and (v.brief).client_form - 'sent_at' = v_form then return 'SAME'; end if;
  -- An answer the owner has changed or added keeps the owner's words. The client's version stays readable in client_form.
  -- Before the first form, the story and budget came from the client's own message.
  v_before := coalesce((v.brief).client_form->'answers', jsonb_strip_nulls(jsonb_build_object('story', left((v.request).message, 8000), 'budget', (v.request).budget_range)));
  select coalesce(jsonb_object_agg(o.key, o.value), '{}') into v_kept from jsonb_each((v.brief).answers) o where o.value is distinct from v_before->o.key;
  update public.briefs set answers = v_answers || v_kept, client_form = v_form || jsonb_build_object('sent_at', now()),
    service = case when (v.brief).service = coalesce((v.brief).client_form->>'service', (v.request).raw_payload->>'service_interest', 'lainnya') or (v.brief).service = 'lainnya' then p_service else (v.brief).service end
  where id = (v.brief).id;
  return case when (v.brief).client_form is null then 'NEW' else 'UPDATED' end;
end;
$$;

-- The folder a new file may go to. At most five files per request, and a ceiling for all of them together so storage never fills up.
create function public.get_order_upload(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v record; v_total bigint := 0;
begin
  select * into v from private.order_form_place(p_token);
  if v.state is null then return null; end if;
  if v.state = 'OPEN' and to_regclass('storage.objects') is not null then
    execute $q$select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o where o.bucket_id = 'berkas-klien'$q$ into v_total;
  end if;
  return jsonb_build_object('folder', (v.request).id, 'state', case when v.state <> 'OPEN' then v.state when jsonb_array_length(private.order_files((v.request).id)) >= 5 or v_total > 400000000 then 'FULL' else 'OPEN' end);
end;
$$;

-- A client who is sure starts with a name and number only. The mark keeps the standard sentence out of the form's story.
create function public.mark_sure_request(p_submission_id uuid) returns text
language sql security definer set search_path = '' as $$
  update public.inbound_requests r set raw_payload = r.raw_payload || '{"sure": true}'
  where r.source = 'WEBSITE' and r.raw_payload->>'submission_id' = p_submission_id::text and r.created_at > now() - interval '1 day' returning r.tracking_token;
$$;

revoke all on function private.order_form_place(text), private.order_files(uuid), public.get_order_form(text), public.submit_order_form(text, text, jsonb, text, text), public.get_order_upload(text), public.mark_sure_request(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_order_form(text), public.submit_order_form(text, text, jsonb, text, text), public.get_order_upload(text), public.mark_sure_request(uuid) to service_role;

do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('berkas-klien', 'berkas-klien', false, 5242880, array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/csv', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
  on conflict (id) do nothing;
  execute $p$create policy client_files_select on storage.objects for select to authenticated using (bucket_id = 'berkas-klien' and (select private.has_owner_aal2()))$p$;
  execute $p$create policy client_files_delete on storage.objects for delete to authenticated using (bucket_id = 'berkas-klien' and (select private.has_owner_aal2()))$p$;
end;
$$;
