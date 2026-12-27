-- RUANG DIGITAL — Removing archived clients, leads and messages for good (OWNER, 27 December 2026)
-- Practice entries could only be archived, so they never went away. Two steps on purpose: archive first, then remove.
-- A record with a quotation, invoice, payment or project behind it stays, because that history has to be kept.

create or replace trigger trg_clients_prevent_delete before delete on public.clients for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.prevent_clients_hard_delete();
create or replace trigger trg_client_communications_prevent_delete before delete on public.client_communications for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.prevent_client_communications_delete();
create or replace trigger trg_leads_prevent_delete before delete on public.leads for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.prevent_leads_delete();
create or replace trigger trg_inbound_requests_prevent_delete before delete on public.inbound_requests for each row
  when (current_setting('app.removing_document', true) is distinct from 'on') execute function private.prevent_inbound_requests_delete();

create function public.delete_archived_record(p_kind text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_workspace uuid := private.require_owner_workspace(); v_name text; v_archived boolean;
begin
  if p_kind = 'clients' then
    select name, status = 'ARCHIVED' into v_name, v_archived from public.clients where id = p_id and workspace_id = v_workspace for update;
  elsif p_kind = 'leads' then
    select title, archived_at is not null into v_name, v_archived from public.leads where id = p_id and workspace_id = v_workspace for update;
  elsif p_kind = 'inbound_requests' then
    select sender_name, status = 'ARCHIVED' into v_name, v_archived from public.inbound_requests where id = p_id and workspace_id = v_workspace for update;
  else
    raise exception 'Unknown kind.' using errcode = '22023';
  end if;
  if v_name is null then raise exception 'Record not found.' using errcode = 'P0001'; end if;
  if not v_archived then raise exception 'Archive the record first.' using errcode = 'P0001'; end if;
  if (p_kind = 'clients' and (exists (select 1 from public.quotations where client_id = p_id) or exists (select 1 from public.invoices where client_id = p_id)
      or exists (select 1 from public.payments where client_id = p_id) or exists (select 1 from public.projects where client_id = p_id)))
    or (p_kind = 'leads' and exists (select 1 from public.quotations where lead_id = p_id))
    or (p_kind = 'inbound_requests' and exists (select 1 from public.leads where inbound_request_id = p_id)) then
    raise exception 'Record in use cannot be removed.' using errcode = 'P0001';
  end if;
  perform set_config('app.removing_document', 'on', true);
  if p_kind = 'clients' then
    update public.inbound_requests set status = 'ARCHIVED' where converted_client_id = p_id and converted_lead_id is null;
    delete from public.client_communications where client_id = p_id;
    delete from public.clients where id = p_id;
  elsif p_kind = 'leads' then
    update public.inbound_requests set status = 'ARCHIVED' where converted_lead_id = p_id and converted_client_id is null;
    delete from public.leads where id = p_id;
  else
    delete from public.inbound_requests where id = p_id;
  end if;
  perform set_config('app.removing_document', 'off', true);
  -- Only the name: someone who asked to be removed should not live on in the log.
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state)
  values (v_workspace, (select auth.uid()), 'DELETE', p_kind, p_id, jsonb_build_object('name', v_name));
end;
$$;
revoke all on function public.delete_archived_record(text, uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_archived_record(text, uuid) to authenticated;
