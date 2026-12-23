-- RUANG DIGITAL — Public website intake for inbound_requests (MASTER_PRD §13, §46.2, §47)
-- Callable only by the website server (service_role). anon/authenticated have no access.
-- Creates a NEW inbound request only; never a client, lead, order or project.
create function public.submit_website_inbound_request(
  p_submission_id uuid,
  p_sender_name text,
  p_sender_phone text,
  p_sender_email text,
  p_company_name text,
  p_budget_range text,
  p_message text,
  p_service_interest text,
  p_ip_hash text
)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_workspace_count integer;
begin
  if p_submission_id is null or coalesce(trim(p_ip_hash), '') = ''
    or coalesce(char_length(trim(p_sender_name)), 0) not between 2 and 100
    or coalesce(char_length(trim(p_sender_phone)), 0) not between 8 and 20
    or coalesce(char_length(trim(p_message)), 0) not between 10 and 3000
    or char_length(p_sender_email) > 200 or char_length(p_company_name) > 150
    or char_length(p_budget_range) > 60 or char_length(p_service_interest) > 60
    or char_length(p_ip_hash) > 128 then
    raise exception 'Invalid website inquiry.' using errcode = '22023';
  end if;

  -- The target workspace is resolved here, never supplied by the caller.
  select count(distinct up.workspace_id), min(up.workspace_id::text)::uuid
    into v_workspace_count, v_workspace_id
    from public.user_profiles up
    where up.role = 'OWNER' and up.status = 'ACTIVE';
  if v_workspace_count <> 1 then
    raise exception 'Website intake requires exactly one active OWNER workspace.' using errcode = 'P0001';
  end if;

  -- Serialize intake so retries and rate limits cannot race.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('website_intake:' || v_workspace_id::text, 0));

  if exists (
    select 1 from public.inbound_requests r
    where r.workspace_id = v_workspace_id and r.source = 'WEBSITE'
      and r.raw_payload->>'submission_id' = p_submission_id::text
  ) then
    return 'ACCEPTED';
  end if;

  if (
    select count(*) filter (where r.raw_payload->>'ip_hash' = p_ip_hash) >= 5 or count(*) >= 60
    from public.inbound_requests r
    where r.workspace_id = v_workspace_id and r.source = 'WEBSITE'
      and r.created_at > now() - interval '1 hour'
  ) then
    return 'RATE_LIMITED';
  end if;

  insert into public.inbound_requests(
    workspace_id, source, sender_name, sender_phone, sender_email, company_name, budget_range, message, raw_payload
  ) values (
    v_workspace_id, 'WEBSITE', trim(p_sender_name), trim(p_sender_phone), nullif(trim(p_sender_email), ''),
    nullif(trim(p_company_name), ''), nullif(trim(p_budget_range), ''), trim(p_message),
    jsonb_build_object('submission_id', p_submission_id, 'service_interest', p_service_interest, 'ip_hash', p_ip_hash)
  );
  return 'ACCEPTED';
end;
$$;
revoke all on function public.submit_website_inbound_request(uuid,text,text,text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_website_inbound_request(uuid,text,text,text,text,text,text,text,text) to service_role;
