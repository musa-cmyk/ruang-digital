-- RUANG DIGITAL — A client can read and accept a quotation from a secret link, and the OWNER chooses the works on the home page

-- ---------------------------------------------------------------------------
-- 1. Quotation link. The token is the client's access, as with invoices.
-- ---------------------------------------------------------------------------
alter table public.quotation_versions
  add column public_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  add column accepted_name text null check (char_length(trim(accepted_name)) between 2 and 100),
  add column accepted_at timestamptz null,
  add constraint quotation_versions_acceptance_check check ((accepted_name is null) = (accepted_at is null) and (accepted_at is null or status <> 'DRAFT'));

-- Only the client's own answer may fill these columns, and a link never changes.
create function private.guard_quotation_link() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.public_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    new.accepted_name := null;
    new.accepted_at := null;
  else
    new.public_token := old.public_token;
    if old.accepted_at is not null then new.accepted_name := old.accepted_name; new.accepted_at := old.accepted_at; end if;
  end if;
  return new;
end;
$$;
create trigger trg_quotation_versions_link before insert or update on public.quotation_versions for each row execute function private.guard_quotation_link();

-- Works on the newest issued version only. Dates are Jakarta dates.
create function private.quotation_link_state(p_version public.quotation_versions) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when p_version.status = 'ACCEPTED' then 'ACCEPTED'
    when exists (select 1 from public.quotation_versions n where n.quotation_id = p_version.quotation_id and n.version_number > p_version.version_number and n.status <> 'DRAFT') then 'SUPERSEDED'
    when p_version.status not in ('ISSUED', 'SENT', 'NEGOTIATION') then 'CLOSED'
    when p_version.valid_until < (now() at time zone 'Asia/Jakarta')::date then 'EXPIRED'
    else 'OPEN' end;
$$;

create function public.get_public_quotation(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'quotation_number', q.quotation_number, 'version_number', v.version_number, 'state', private.quotation_link_state(v), 'valid_until', v.valid_until,
    'scope', v.scope, 'timeline', v.timeline, 'payment_terms', v.payment_terms, 'revision_terms', v.revision_terms,
    'subtotal', v.subtotal, 'discount', v.discount, 'tax', v.tax, 'total', v.total, 'accepted_name', v.accepted_name, 'accepted_at', v.accepted_at,
    'client_name', coalesce(c.name, l.company_name, l.contact_name),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('description', i.description, 'quantity', i.quantity, 'unit', i.unit, 'unit_price', i.unit_price, 'total', i.total) order by i.sort_order, i.created_at), '[]') from public.quotation_items i where i.quotation_version_id = v.id),
    'business', (select jsonb_build_object('name', coalesce(b.legal_name, b.business_name), 'address', b.address) from public.business_profiles b where b.workspace_id = q.workspace_id)
  )
  from public.quotation_versions v
  join public.quotations q on q.id = v.quotation_id
  left join public.clients c on c.id = q.client_id
  left join public.leads l on l.id = q.lead_id
  where v.public_token = p_token and v.status <> 'DRAFT';
$$;

create function public.accept_public_quotation(p_token text, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_version public.quotation_versions%rowtype; v_workspace uuid; v_state text;
begin
  select q.workspace_id into v_workspace from public.quotations q join public.quotation_versions v on v.quotation_id = q.id where v.public_token = p_token for update of q;
  select * into v_version from public.quotation_versions where public_token = p_token and status <> 'DRAFT' for update;
  if v_version.id is null then return 'UNKNOWN'; end if;
  v_state := private.quotation_link_state(v_version);
  if v_state <> 'OPEN' then return v_state; end if;
  update public.quotation_versions set status = 'ACCEPTED', accepted_name = trim(p_name), accepted_at = now() where id = v_version.id;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, before_state, after_state)
  values (v_workspace, null, 'CLIENT_ACCEPT', 'quotation_versions', v_version.id, jsonb_build_object('status', v_version.status), jsonb_build_object('status', 'ACCEPTED', 'accepted_name', trim(p_name), 'total', v_version.total));
  return 'OK';
end;
$$;

revoke all on function private.guard_quotation_link(), private.quotation_link_state(public.quotation_versions), public.get_public_quotation(text), public.accept_public_quotation(text, text) from public, anon, authenticated, service_role;
grant execute on function public.get_public_quotation(text), public.accept_public_quotation(text, text) to service_role;

-- ---------------------------------------------------------------------------
-- 2. Works chosen for the home page come first.
-- ---------------------------------------------------------------------------
alter table public.portfolio_items add column is_featured boolean not null default false;
grant update (is_featured) on public.portfolio_items to authenticated;

create or replace function public.get_public_portfolio() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'category', i.category, 'summary', i.summary, 'live_url', i.live_url, 'image_path', i.image_path) order by i.is_featured desc, i.published_at desc), '[]')
  from (select * from public.portfolio_items where is_published order by is_featured desc, published_at desc limit 24) i;
$$;
