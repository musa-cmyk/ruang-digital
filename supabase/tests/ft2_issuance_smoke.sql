-- FT2 verification; run inside a transaction and ROLLBACK it.
-- IMPORTANT: never use a real client; this creates only transaction-local test rows.
select set_config('request.jwt.claim.sub',
 (select auth_user_id::text from public.user_profiles where role='OWNER' and status='ACTIVE' limit 1), true);
set local role authenticated;
do $ft2_smoke$
declare
 v_owner uuid := (select auth.uid());
 v_workspace uuid;
 v_client uuid; v_qid uuid; v_vid uuid; v_v2 uuid;
 v_created jsonb; v_issued jsonb; v_retry jsonb; v_clone jsonb; v_second jsonb;
 v_number text; v_before bigint; v_after bigint;
 v_count integer; v_rejected boolean;
begin
 select workspace_id into strict v_workspace from public.user_profiles
 where auth_user_id=v_owner and role='OWNER' and status='ACTIVE';
 insert into public.clients(workspace_id,name,type)
 values(v_workspace,'FT2 ROLLBACK TEST ONLY','INDIVIDUAL') returning id into v_client;
 v_created := public.create_quotation_draft(v_client,null);
 v_qid := (v_created->'quotation'->>'id')::uuid;
 v_vid := (v_created->'initialVersion'->>'id')::uuid;
 if v_qid is null or v_vid is null then raise exception 'FT2 draft RPC invalid'; end if;
 insert into public.quotation_items(quotation_version_id,description,quantity,unit_price,total)
 values(v_vid,'FT2 rollback item',2,125,250);
 select next_value into strict v_before from public.number_sequences
 where workspace_id=v_workspace and sequence_key='QUOTATION';
 v_issued := public.issue_quotation_version(v_vid);
 v_number := v_issued->'quotation'->>'quotation_number';
 if v_issued->'version'->>'status'<>'ISSUED' or v_number is null
 then raise exception 'FT2 status/number missing'; end if;
 select next_value into strict v_after from public.number_sequences
 where workspace_id=v_workspace and sequence_key='QUOTATION';
 if v_after<>v_before+1 then raise exception 'FT2 number not allocated exactly once'; end if;
 select count(*) into v_count from public.audit_logs
 where entity_id=v_vid and action='ISSUE' and entity_type='quotation_versions';
 if v_count<>1 then raise exception 'FT2 audit missing/duplicated'; end if;
 v_retry:=public.issue_quotation_version(v_vid);
 if v_retry->'quotation'->>'quotation_number' is distinct from v_number
 then raise exception 'FT2 retry changed number'; end if;
 select next_value into strict v_after from public.number_sequences
 where workspace_id=v_workspace and sequence_key='QUOTATION';
 if v_after<>v_before+1 then raise exception 'FT2 retry consumed number'; end if;
 select count(*) into v_count from public.audit_logs where entity_id=v_vid and action='ISSUE';
 if v_count<>1 then raise exception 'FT2 retry added audit row'; end if;
 v_rejected:=false;
 begin
  update public.quotation_versions set discount=1 where id=v_vid;
 exception when sqlstate 'P0001' then v_rejected:=true;
 end;
 if not v_rejected then raise exception 'FT2 issued content changed'; end if;
 v_rejected:=false;
 begin
  insert into public.quotation_items(quotation_version_id,description,quantity,unit_price,total)
  values(v_vid,'should reject',1,1,1);
 exception when sqlstate 'P0001' then v_rejected:=true;
 end;
 if not v_rejected then raise exception 'FT2 issued item accepted'; end if;
 v_clone:=public.create_quotation_version(v_qid,v_vid);
 v_v2:=(v_clone->>'id')::uuid;
 if v_clone->>'status'<>'DRAFT' then raise exception 'FT2 V2 not DRAFT'; end if;
 v_second:=public.issue_quotation_version(v_v2);
 if v_second->'quotation'->>'quotation_number' is distinct from v_number
 then raise exception 'FT2 V2 did not reuse parent number'; end if;
 select next_value into strict v_after from public.number_sequences
 where workspace_id=v_workspace and sequence_key='QUOTATION';
 if v_after<>v_before+1 then raise exception 'FT2 V2 consumed duplicate number'; end if;
 select count(*) into v_count from public.audit_logs
 where action='ISSUE' and entity_type='quotation_versions' and entity_id in (v_vid,v_v2);
 if v_count<>2 then raise exception 'FT2 V2 missing audit row'; end if;
 v_rejected:=false;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin
  perform public.issue_quotation_version(v_v2);
 exception when sqlstate 'P0001' then v_rejected:=true;
 end;
 if not v_rejected then raise exception 'FT2 non-owner access accepted'; end if;
 perform set_config('request.jwt.claim.sub',v_owner::text,true);
end $ft2_smoke$;
