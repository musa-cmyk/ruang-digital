/**
 * @file apps/owner/src/lib/prices/service.ts
 * @description Prices of templates, packages, invitations and services. A code without a row keeps the price written in the program.
 */

import { isPriceCode, promoRows, type PriceGroupId, type PriceRow } from '@ruang-digital/business';
import type { CrmError, CrmResult } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

function priceError(error: { message?: string; code?: string }): CrmError {
  if (/price_list_promo/.test(error.message ?? '')) return { code: 'VALIDATION_ERROR', message: 'Promo belum benar. Harganya harus di bawah harga biasa, dan hari terakhirnya tidak boleh sebelum tanggal mulai.' };
  if (error.code === '23514' || error.code === '22003') return { code: 'VALIDATION_ERROR', message: 'Harga paling sedikit Rp1.000.' };
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  return { code: 'DATABASE_ERROR', message: 'Harga belum bisa diproses. Coba lagi sebentar.' };
}
const done = (error: { message?: string; code?: string } | null): CrmResult<null> => (error ? { success: false, error: priceError(error) } : { success: true, data: null });

export async function listPrices(): Promise<CrmResult<PriceRow[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('price_list').select('code, price, promo_price, promo_from, promo_until').eq('workspace_id', owner.data.workspaceId);
  return error ? { success: false, error: priceError(error) } : { success: true, data };
}

export async function savePrice(row: PriceRow): Promise<CrmResult<null>> {
  if (!isPriceCode(row.code) || !Number.isInteger(row.price) || (row.promo_price !== null && !Number.isInteger(row.promo_price))) return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Isi harganya dengan angka bulat.' } };
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { code, price, promo_price, promo_from, promo_until } = row;
  return done((await supabase.from('price_list').upsert({ workspace_id: owner.data.workspaceId, code, price, promo_price, promo_from, promo_until })).error);
}

/** Back to the usual price. */
export async function clearPrice(code: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  return done((await supabase.from('price_list').delete().eq('workspace_id', owner.data.workspaceId).eq('code', code)).error);
}

export async function startPromo(groups: PriceGroupId[], percent: number, from: string | null, until: string | null): Promise<CrmResult<null>> {
  if (!Number.isInteger(percent) || percent < 1 || percent > 90) return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Potongannya antara 1 dan 90 persen.' } };
  const current = await listPrices();
  if (!current.success) return current;
  const rows = promoRows(groups, percent, from, until, current.data);
  if (rows.length === 0) return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Pilih dulu yang ikut promo.' } };
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  return done((await supabase.from('price_list').upsert(rows.map((row) => ({ ...row, workspace_id: owner.data.workspaceId })))).error);
}

export async function stopPromos(): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  return done((await supabase.from('price_list').update({ promo_price: null, promo_from: null, promo_until: null }).eq('workspace_id', owner.data.workspaceId).not('promo_price', 'is', null)).error);
}
