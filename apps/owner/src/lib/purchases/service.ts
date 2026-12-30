/**
 * @file apps/owner/src/lib/purchases/service.ts
 * @description Templates bought on the site. The database makes the client, invoice, payment and key in one go when the owner has seen the money.
 */

import { isPayWay } from '@ruang-digital/business';
import type { CrmResult, PurchaseRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

export type Purchase = Omit<PurchaseRead, 'workspace_id' | 'key_id'>;
const failed = (message: string) => ({ success: false, error: { code: 'DATABASE_ERROR', message } }) as const;

async function open() {
  const supabase = await createClient();
  return { supabase, owner: await getAuthorizedWorkspace(supabase) };
}

export async function listPurchases(): Promise<CrmResult<Purchase[]>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('purchases').select('id, number, token, buyer_name, buyer_phone, buyer_email, title, codes, all_templates, price, cut, amount, status, method, claimed_at, paid_at, invoice_id, created_at').eq('workspace_id', owner.data.workspaceId).neq('status', 'CANCELLED').order('created_at', { ascending: false }).limit(300);
  return error ? failed('Pembelian belum bisa dimuat. Coba lagi sebentar.') : { success: true, data };
}

export async function listClaimedPurchases(): Promise<CrmResult<Purchase[]>> {
  const result = await listPurchases();
  return result.success ? { success: true, data: result.data.filter((item) => item.status === 'CLAIMED') } : result;
}

/** Codes with a file in BoxQu, to warn before a buyer gets a key to an empty shelf. */
export async function stockedCodes(): Promise<CrmResult<string[]>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('box_items').select('code').eq('workspace_id', owner.data.workspaceId).not('file_path', 'is', null).limit(1000);
  return error ? failed('Isi gudang belum bisa dimuat.') : { success: true, data: data.map((row) => row.code) };
}

export async function confirmPurchase(id: string, method: string): Promise<CrmResult<null>> {
  if (!isPayWay(method)) return failed('Pilih uangnya masuk lewat apa.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('confirm_purchase', { p_id: id, p_method: method });
  if (error) return failed('Belum tersimpan. Coba lagi sebentar.');
  return data?.status === 'OK' || data?.status === 'ALREADY' ? { success: true, data: null } : failed('Pembelian ini sudah dibatalkan atau dihapus. Muat ulang halaman.');
}

export async function cancelPurchase(id: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('cancel_purchase', { p_id: id });
  return error ? failed('Belum tersimpan. Coba lagi sebentar.') : data === 'OK' ? { success: true, data: null } : failed('Pembelian ini sudah lunas atau sudah dibatalkan. Muat ulang halaman.');
}
