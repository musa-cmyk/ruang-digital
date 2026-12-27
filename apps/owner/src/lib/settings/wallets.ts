/**
 * @file apps/owner/src/lib/settings/wallets.ts
 * @description The QRIS code and the DANA, OVO and GoPay numbers clients can pay an invoice to. The database asks for a code on every change.
 */

import { readQris } from '@ruang-digital/business';
import type { CrmResult, EWalletRead, SaveEWalletInput } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

const invalid = (message: string) => ({ success: false as const, error: { code: 'VALIDATION_ERROR' as const, message } });

/** Written as people type it (+62, spaces, dashes), stored as 08… because that is what a client types into the e-wallet. */
export const walletNumber = (value: string) => value.replace(/\D/g, '').replace(/^(62|(?=8))/, '0').replace(/^00/, '0');

export async function listEWallets(): Promise<CrmResult<EWalletRead[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('e_wallets').select('provider, number, holder_name, is_active').eq('workspace_id', owner.data.workspaceId).order('provider');
  return error ? { success: false, error: { code: 'DATABASE_ERROR', message: 'E-wallet belum bisa dimuat. Muat ulang halaman.' } } : { success: true, data: data ?? [] };
}

export async function saveEWallet(input: SaveEWalletInput): Promise<CrmResult<null>> {
  const qris = input.provider === 'QRIS';
  const merchant = qris ? readQris(input.number) : null;
  if (qris && !merchant) return invalid('Ini bukan QRIS toko yang bisa dipakai berulang. Pakai gambar QRIS dari aplikasi merchant-mu.');
  const number = qris ? input.number.trim() : walletNumber(input.number);
  if (!qris && !/^08\d{8,11}$/.test(number)) return invalid('Nomor belum benar. Contohnya 0812 3456 7890.');
  const holder = merchant?.name ?? input.holder_name.trim();
  if (holder.length < 2 || holder.length > 80) return invalid('Isi nama yang muncul di e-wallet, 2 sampai 80 huruf.');
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.rpc('save_e_wallet', { p_provider: input.provider, p_number: number, p_holder: holder, p_active: input.is_active });
  if (!error) return { success: true, data: null };
  if (/code is required/i.test(error.message)) return { success: false, error: { code: 'UNAUTHORIZED', message: 'Masukkan kode dari aplikasi authenticator dulu, lalu simpan lagi.' } };
  if (error.code === '42501') return { success: false, error: { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' } };
  return { success: false, error: { code: 'DATABASE_ERROR', message: 'Belum tersimpan. Coba lagi sebentar.' } };
}

/** Needs no code, because the number itself stays as it was saved. */
export async function setEWalletShown(provider: EWalletRead['provider'], shown: boolean): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.rpc('set_e_wallet_shown', { p_provider: provider, p_shown: shown });
  return error ? { success: false, error: { code: 'DATABASE_ERROR', message: 'Belum tersimpan. Coba lagi sebentar.' } } : { success: true, data: null };
}
