/**
 * @file apps/owner/src/lib/invitations/service.ts
 * @description Digital invitations made by visitors. The owner confirms payments, hides or deletes; the contents stay the maker's.
 */

import { planOf } from '@ruang-digital/business';
import type { CrmResult, InvitationRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

export interface Invitation { id: string; number: number; slug: string; title: string; date: string | null; plan: string | null; wanted: string; price: number | null; model: string; is_hidden: boolean; created_at: string; expires_at: string | null }
const COLUMNS = 'id, number, slug, model, plan, wanted, price, data, is_hidden, created_at, expires_at';
const failed = (message: string) => ({ success: false, error: { code: 'DATABASE_ERROR', message } }) as const;

function read(row: Pick<InvitationRead, 'id' | 'number' | 'slug' | 'model' | 'plan' | 'wanted' | 'price' | 'data' | 'is_hidden' | 'created_at' | 'expires_at'>): Invitation {
  const { data, ...rest } = row;
  const content = (data ?? {}) as { nick1?: string; nick2?: string; events?: Array<{ date?: string }> };
  return { ...rest, title: [content.nick1, content.nick2].filter(Boolean).join(' & ') || 'Tanpa nama', date: content.events?.map((event) => event.date ?? '').filter(Boolean).sort()[0] ?? null };
}

export async function listInvitations(): Promise<CrmResult<Invitation[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('invitations').select(COLUMNS).eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false }).limit(300);
  return error ? failed('Undangan belum bisa dimuat. Coba lagi sebentar.') : { success: true, data: data.map(read) };
}

export async function listWaitingInvitations(): Promise<CrmResult<Invitation[]>> {
  const result = await listInvitations();
  return result.success ? { success: true, data: result.data.filter((item) => item.wanted !== item.plan && !item.is_hidden) } : result;
}

export async function activateInvitation(id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data: row } = await supabase.from('invitations').select('wanted, price').eq('id', id).maybeSingle();
  const plan = planOf(row?.wanted);
  if (!plan) return failed('Undangannya tidak ditemukan. Muat ulang halaman.');
  const { data, error } = await supabase.rpc('activate_invitation', { p_id: id, p_price: row?.price ?? plan.price });
  if (error) return failed('Belum tersimpan. Coba lagi sebentar.');
  return data === 'OK' ? { success: true, data: null } : failed('Undangan ini sudah tayang atau sudah dihapus. Muat ulang halaman.');
}

export async function hideInvitation(id: string, hidden: boolean): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('invitations').update({ is_hidden: hidden }).eq('id', id);
  return error ? failed('Belum tersimpan. Coba lagi sebentar.') : { success: true, data: null };
}

export async function deleteInvitation(id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('invitations').delete().eq('id', id);
  return error ? failed('Belum terhapus. Coba lagi sebentar.') : { success: true, data: null };
}
