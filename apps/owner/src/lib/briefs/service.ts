/**
 * @file apps/owner/src/lib/briefs/service.ts
 * @description Owner access to design sheets: a client's request on its way to an outline.
 */

import { shownFileName, WEBSITE_SERVICES } from '@ruang-digital/business';
import type { BriefRead, BriefStatus, CrmError, CrmResult, TablesInsert } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';
import { BRIEF_SERVICES, BRIEF_STATUS } from './questions';

const notFound: CrmResult<never> = { success: false, error: { code: 'NOT_FOUND', message: 'Rancangan tidak ditemukan.' } };
function briefError(error: { message?: string; code?: string }): CrmError {
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  if (error.code === '23514') return { code: 'VALIDATION_ERROR', message: 'Judulnya perlu 2 sampai 160 huruf, dan isinya tidak boleh terlalu panjang.' };
  return { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' };
}
async function ownerClient() {
  const supabase = await createClient();
  return { supabase, owner: await getAuthorizedWorkspace(supabase) };
}

export type BriefPerson = { name: string; phone: string | null; href: string } | null;
export interface ClientFile { path: string; name: string; size: number; link: string | null }
export type BriefDetail = { brief: BriefRead; person: BriefPerson; clients: Array<{ id: string; name: string }>; /** null when the list could not be read. */ files: ClientFile[] | null };

const CLIENT_FILES = 'berkas-klien';
type Supabase = Awaited<ReturnType<typeof createClient>>;
/** The links open for one hour and save the file instead of showing it. */
async function clientFiles(supabase: Supabase, requestId: string | null): Promise<ClientFile[] | null> {
  if (!requestId) return [];
  const bucket = supabase.storage.from(CLIENT_FILES);
  const { data, error } = await bucket.list(requestId, { limit: 20, sortBy: { column: 'created_at', order: 'asc' } });
  if (error) return null;
  return Promise.all(data.map(async (file) => {
    const path = `${requestId}/${file.name}`;
    const name = shownFileName(path);
    const signed = await bucket.createSignedUrl(path, 3600, { download: name });
    return { path, name, size: Number(file.metadata?.size ?? 0), link: signed.data?.signedUrl ?? null };
  }));
}
/** Files of a request that is being removed. A failure here never stops the removal itself. */
export async function removeClientFiles(supabase: Supabase, requestId: string): Promise<void> {
  try {
    const { data } = await supabase.storage.from(CLIENT_FILES).list(requestId, { limit: 100 });
    if (data?.length) await supabase.storage.from(CLIENT_FILES).remove(data.map((file) => `${requestId}/${file.name}`));
  } catch { /* the rows matter more */ }
}
export async function deleteClientFile(briefId: string, path: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { data: brief } = await supabase.from('briefs').select('inbound_request_id').eq('id', briefId).maybeSingle();
  if (!brief?.inbound_request_id || !path.startsWith(`${brief.inbound_request_id}/`)) return notFound;
  const { data, error } = await supabase.storage.from(CLIENT_FILES).remove([path]);
  return error || !data?.length ? { success: false, error: { code: 'DATABASE_ERROR', message: 'Berkasnya belum terhapus. Coba lagi sebentar.' } } : { success: true, data: null };
}

export async function listBriefs(): Promise<CrmResult<BriefRead[]>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('briefs').select('*').order('number', { ascending: false });
  return error ? { success: false, error: briefError(error) } : { success: true, data: data ?? [] };
}

export async function getBrief(id: string): Promise<CrmResult<BriefDetail>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { data: brief, error } = await supabase.from('briefs').select('*').eq('id', id).maybeSingle();
  if (error) return error.code === '22P02' ? notFound : { success: false, error: briefError(error) };
  if (!brief) return notFound;
  const [client, lead, request, clients, files] = await Promise.all([
    brief.client_id ? supabase.from('clients').select('name, phone').eq('id', brief.client_id).maybeSingle() : null,
    brief.lead_id ? supabase.from('leads').select('contact_name, contact_phone').eq('id', brief.lead_id).maybeSingle() : null,
    brief.inbound_request_id ? supabase.from('inbound_requests').select('sender_name, sender_phone').eq('id', brief.inbound_request_id).maybeSingle() : null,
    supabase.from('clients').select('id, name').eq('workspace_id', owner.data.workspaceId).eq('status', 'ACTIVE').order('name'),
    clientFiles(supabase, brief.inbound_request_id),
  ]);
  const person: BriefPerson = client?.data ? { name: client.data.name, phone: client.data.phone, href: `/crm/clients/${brief.client_id}` }
    : lead?.data ? { name: lead.data.contact_name, phone: lead.data.contact_phone, href: `/crm/leads/${brief.lead_id}` }
    : request?.data ? { name: request.data.sender_name, phone: request.data.sender_phone, href: `/inbox/${brief.inbound_request_id}` } : null;
  return { success: true, data: { brief, person, clients: clients.data ?? [], files } };
}

/** The website stores the label of the chosen service, older rows its id. */
const serviceOf = (value: unknown) => WEBSITE_SERVICES.find((service) => service.id === value || service.label === value)?.id ?? 'lainnya';
const shortTitle = (text: string) => text.slice(0, 160).trim();

/** One sheet per message or lead: a second press opens the first one. */
export async function startBrief(from: { kind: 'inbox' | 'lead'; id: string } | { kind: 'new'; title: string; service: string; clientId: string | null; story: string }): Promise<CrmResult<{ id: string }>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const workspace_id = owner.data.workspaceId;
  const insert = async (values: Omit<TablesInsert<'briefs'>, 'workspace_id'>): Promise<CrmResult<{ id: string }>> => {
    const { data, error } = await supabase.from('briefs').insert({ ...values, workspace_id }).select('id').single();
    return error ? { success: false, error: briefError(error) } : { success: true, data };
  };
  if (from.kind === 'new') return insert({ title: from.title.trim(), service: from.service in BRIEF_SERVICES ? from.service : 'lainnya', client_id: from.clientId, answers: { story: from.story.trim().slice(0, 8000) } });

  const column = from.kind === 'inbox' ? 'inbound_request_id' : 'lead_id';
  const lead = from.kind === 'lead' ? await supabase.from('leads').select('*').eq('id', from.id).maybeSingle() : null;
  const requestId = from.kind === 'inbox' ? from.id : lead?.data?.inbound_request_id;
  const existing = await supabase.from('briefs').select('id').or(`${column}.eq.${from.id}${requestId && requestId !== from.id ? `,inbound_request_id.eq.${requestId}` : ''}`).limit(1);
  if (existing.error) return { success: false, error: briefError(existing.error) };
  if (existing.data[0]) return { success: true, data: existing.data[0] };
  const request = requestId ? await supabase.from('inbound_requests').select('*').eq('id', requestId).maybeSingle() : null;
  if (from.kind === 'inbox' ? !request?.data : !lead?.data) return { success: false, error: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' } };
  const message = request?.data;
  const raw = message?.raw_payload && typeof message.raw_payload === 'object' && !Array.isArray(message.raw_payload) ? message.raw_payload : {};
  const service = serviceOf(raw.service_interest);
  const who = message?.company_name || message?.sender_name || lead?.data?.company_name || lead?.data?.contact_name || '';
  return insert({
    title: shortTitle(lead?.data?.title || `${BRIEF_SERVICES[service] === 'Belum pasti' ? 'Permintaan' : BRIEF_SERVICES[service]} ${who}`), service,
    inbound_request_id: message?.id ?? null, lead_id: lead?.data?.id ?? message?.converted_lead_id ?? null, client_id: lead?.data?.client_id ?? message?.converted_client_id ?? null,
    answers: { story: (message?.message || lead?.data?.notes || '').slice(0, 8000), ...(message?.budget_range ? { budget: message.budget_range } : {}) },
  });
}

export interface BriefInput { title: string; service: string; status: BriefStatus; client_id: string | null; answers: Record<string, string>; outline: string; /** The version on screen, so a newer one (from another tab or from Claude) is never overwritten. */ seen: string }

export async function saveBrief(id: string, input: BriefInput): Promise<CrmResult<{ updatedAt: string }>> {
  if (!(input.status in BRIEF_STATUS) || !(input.service in BRIEF_SERVICES)) return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Pilihannya tidak dikenal.' } };
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const answers = Object.fromEntries(Object.entries(input.answers).filter(([key, value]) => /^[a-z]{2,20}$/.test(key) && typeof value === 'string' && value.trim()).slice(0, 30).map(([key, value]) => [key, value.trim().slice(0, 8000)]));
  const { data, error } = await supabase.from('briefs').update({ title: input.title.trim(), service: input.service, status: input.status, client_id: input.client_id, answers, outline: input.outline.trim() || null }).eq('id', id).eq('updated_at', input.seen).select('updated_at');
  if (error) return { success: false, error: briefError(error) };
  return data[0] ? { success: true, data: { updatedAt: data[0].updated_at } }
    : { success: false, error: { code: 'CONFLICT', message: 'Rancangan ini sudah berubah di tempat lain, misalnya oleh Claude atau kiriman baru dari klien. Salin tulisanmu yang belum tersimpan, lalu muat ulang halaman.' } };
}

export async function deleteBrief(id: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { data: brief } = await supabase.from('briefs').select('inbound_request_id').eq('id', id).maybeSingle();
  const { error } = await supabase.from('briefs').delete().eq('id', id);
  if (!error && brief?.inbound_request_id) await removeClientFiles(supabase, brief.inbound_request_id);
  return error ? { success: false, error: briefError(error) } : { success: true, data: null };
}
