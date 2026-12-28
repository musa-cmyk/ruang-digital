/**
 * @file apps/owner/src/lib/tracking/service.ts
 * @description The link a client uses to follow an order. One request and its project share the same link.
 */

import type { CrmResult } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

export interface ProjectTracking { token: string; phone: string | null; clientName: string; note: string | null; requestId: string | null; requests: Array<{ id: string; label: string }> }
const failed = { success: false, error: { code: 'DATABASE_ERROR', message: 'Tautan pantau belum bisa dimuat. Coba lagi sebentar.' } } as const;

export async function getProjectTracking(projectId: string): Promise<CrmResult<ProjectTracking>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const project = await supabase.from('projects').select('tracking_token, client_note, inbound_request_id, client_id').eq('id', projectId).maybeSingle();
  if (project.error || !project.data) return failed;
  const { client_id, inbound_request_id, client_note, tracking_token } = project.data;
  const [client, requests, taken, own] = await Promise.all([
    supabase.from('clients').select('name, phone').eq('id', client_id).maybeSingle(),
    supabase.from('inbound_requests').select('id, sender_name, company_name, created_at').eq('workspace_id', owner.data.workspaceId).not('status', 'in', '(REJECTED,ARCHIVED)').order('created_at', { ascending: false }).limit(50),
    supabase.from('projects').select('inbound_request_id').not('inbound_request_id', 'is', null),
    inbound_request_id ? supabase.from('inbound_requests').select('id, sender_name, company_name, sender_phone, tracking_token, created_at').eq('id', inbound_request_id).maybeSingle() : null,
  ]);
  if (client.error || requests.error || taken.error || own?.error) return failed;
  const used = new Set(taken.data.map((row) => row.inbound_request_id));
  const label = (row: { sender_name: string; company_name: string | null; created_at: string }) => `${row.sender_name}${row.company_name ? ` (${row.company_name})` : ''}, ${new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(row.created_at))}`;
  const list = [...(own?.data ? [own.data] : []), ...requests.data.filter((row) => !used.has(row.id))].map((row) => ({ id: row.id, label: label(row) }));
  return { success: true, data: { token: own?.data?.tracking_token ?? tracking_token, phone: client.data?.phone ?? own?.data?.sender_phone ?? null, clientName: client.data?.name ?? '', note: client_note, requestId: inbound_request_id, requests: list } };
}

export async function saveProjectTracking(projectId: string, change: { client_note?: string | null; inbound_request_id?: string | null }): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('projects').update(change).eq('id', projectId);
  if (!error) return { success: true, data: null };
  if (error.code === '23505') return { success: false, error: { code: 'CONFLICT', message: 'Permintaan itu sudah terhubung ke proyek lain.' } };
  if (/closed/i.test(error.message)) return { success: false, error: { code: 'CONFLICT', message: 'Proyek ini sudah ditutup. Ubah statusnya dulu kalau mau melanjutkan.' } };
  return { success: false, error: { code: 'DATABASE_ERROR', message: 'Belum tersimpan. Coba lagi sebentar.' } };
}
