/**
 * @file apps/owner/src/lib/crm/remove-service.ts
 * @description Removing an archived client, lead or message for good. The database decides whether it may go.
 */

import type { CrmResult } from '@ruang-digital/types';
import { createClient } from '../supabase/server';
import { getAuthorizedWorkspace } from './auth';
import { removeClientFiles } from '../briefs/service';

export type RemovableKind = 'clients' | 'leads' | 'inbound_requests';

const IN_USE: Record<RemovableKind, string> = {
  clients: 'Klien ini masih punya penawaran, invoice, pembayaran, atau proyek. Hapus itu dulu kalau hanya uji coba. Kalau sungguhan, biarkan di arsip.',
  leads: 'Calon klien ini masih punya penawaran. Hapus penawarannya dulu kalau hanya uji coba.',
  inbound_requests: 'Pesan ini sudah menjadi calon klien. Hapus calon kliennya dulu kalau hanya uji coba.',
};

export async function removeArchivedRecord(kind: RemovableKind, id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.rpc('delete_archived_record', { p_kind: kind, p_id: id });
  if (!error) {
    if (kind === 'inbound_requests') await removeClientFiles(supabase, id);
    return { success: true, data: null };
  }
  if (/in use/.test(error.message)) return { success: false, error: { code: 'CONFLICT', message: IN_USE[kind] } };
  if (/Archive the record/.test(error.message)) return { success: false, error: { code: 'CONFLICT', message: 'Arsipkan dulu, baru bisa dihapus.' } };
  if (/not found/.test(error.message)) return { success: false, error: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' } };
  return { success: false, error: { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' } };
}
