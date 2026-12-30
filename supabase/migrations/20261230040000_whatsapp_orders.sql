-- RUANG DIGITAL — An order that came in through WhatsApp, written down by Claude on the owner's request (30 December 2026)
-- Makes the same two records as the form on the site: a request in the inbox and a design sheet. Not reachable from the site or the control app.

create function private.record_whatsapp_order(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_workspace uuid; v_count integer; v_request public.inbound_requests; v_brief public.briefs; v_answers jsonb; v_others jsonb;
  v_name text := trim(coalesce(p->>'name', '')); v_company text := nullif(trim(p->>'company'), ''); v_service text := coalesce(p->>'service', 'lainnya');
  v_phone text := regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'); v_story text; v_terms text := nullif(p->>'terms', '');
begin
  v_phone := case when v_phone like '0%' then '+62' || substr(v_phone, 2) when v_phone like '62%' then '+' || v_phone else v_phone end;
  select coalesce(jsonb_object_agg(a.key, trim(a.value #>> '{}')), '{}') into v_answers from jsonb_each(coalesce(p->'answers', '{}')) a where trim(a.value #>> '{}') <> '';
  v_story := v_answers->>'story';
  if char_length(v_name) not between 2 and 100 or v_phone !~ '^\+[1-9][0-9]{8,14}$' or v_service not in ('website', 'kasir', 'sekolah', 'template', 'lainnya') or char_length(coalesce(v_story, '')) not between 10 and 2800
    or exists (select 1 from jsonb_object_keys(v_answers) k where k !~ '^[a-z]{2,20}$') or coalesce(v_terms, '2026-01-01') !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'Name, phone, service or story is missing or not valid.' using errcode = '22023';
  end if;
  select count(distinct workspace_id), min(workspace_id::text)::uuid into v_count, v_workspace from public.user_profiles where role = 'OWNER' and status = 'ACTIVE';
  if v_count <> 1 then raise exception 'Workspace is not ready.' using errcode = '55000'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('whatsapp:' || v_workspace::text, 0));

  -- Pasting the same message twice makes one order.
  select r.* into v_request from public.inbound_requests r join public.briefs b on b.inbound_request_id = r.id
  where r.workspace_id = v_workspace and r.sender_phone = v_phone and r.raw_payload->>'story_hash' = md5(v_story) order by r.created_at desc limit 1;
  if v_request.id is not null then
    select * into v_brief from public.briefs where inbound_request_id = v_request.id;
    return jsonb_build_object('status', 'ALREADY', 'number', v_brief.number, 'token', v_request.tracking_token);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('number', b.number, 'title', b.title, 'status', b.status) order by b.number), '[]') into v_others
  from public.briefs b join public.inbound_requests r on r.id = b.inbound_request_id where b.workspace_id = v_workspace and r.sender_phone = v_phone;

  insert into public.inbound_requests (workspace_id, source, sender_name, sender_phone, sender_email, company_name, budget_range, message, raw_payload)
  values (v_workspace, 'WHATSAPP', v_name, v_phone, nullif(trim(p->>'email'), ''), left(v_company, 150), left(v_answers->>'budget', 60),
    'Kebutuhan: ' || case v_service when 'website' then 'Pembuatan website' when 'kasir' then 'Aplikasi kasir & web toko' when 'sekolah' then 'Aplikasi sekolah & Apps Script' when 'template' then 'Template & produk digital' else 'Belum tahu, mau tanya dulu' end || E'\n\n' || v_story,
    jsonb_build_object('service_interest', v_service, 'story_hash', md5(v_story))) returning * into v_request;
  -- Only a client who says yes to the prices and terms gets a form with that mark. The others can still fill in the form behind their link.
  if v_terms is not null then
    perform public.submit_order_form(v_request.tracking_token, v_service, v_answers, 'whatsapp', v_terms);
  else
    insert into public.briefs (workspace_id, title, service, inbound_request_id, answers)
    values (v_workspace, left(case v_service when 'website' then 'Website ' when 'kasir' then 'Aplikasi kasir dan toko ' when 'sekolah' then 'Aplikasi sekolah ' when 'template' then 'Template dan produk digital ' else 'Permintaan ' end || coalesce(v_company, v_name), 160), v_service, v_request.id, v_answers);
  end if;
  select * into v_brief from public.briefs where inbound_request_id = v_request.id;
  return jsonb_build_object('status', 'NEW', 'number', v_brief.number, 'token', v_request.tracking_token, 'others', v_others);
end;
$$;
revoke all on function private.record_whatsapp_order(jsonb) from public, anon, authenticated, service_role;
