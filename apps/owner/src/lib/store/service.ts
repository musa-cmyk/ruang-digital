/**
 * @file apps/owner/src/lib/store/service.ts
 * @description Products on the public storefront. Payment and delivery happen on the owner's Lynk.id page.
 */

import { productSlug } from '@ruang-digital/business';
import type { CrmError, CrmResult, StoreProductRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { WEBSITE_URL } from '../finance/format';
import { PORTFOLIO_BUCKET } from '../portfolio/service';
import { createClient } from '../supabase/server';

function storeError(error: { message?: string; code?: string }): CrmError {
  const text = error.message ?? '';
  if (/slug_unique/.test(text)) return { code: 'CONFLICT', message: 'Sudah ada produk dengan nama yang mirip. Pakai nama lain.' };
  if (/store_products_promo/.test(text)) return { code: 'VALIDATION_ERROR', message: 'Promo belum benar. Harganya harus di bawah harga biasa dan hari terakhirnya, kalau diisi, tidak boleh sebelum tanggal mulai.' };
  if (/buy_url/.test(text)) return { code: 'VALIDATION_ERROR', message: 'Tautan beli harus dari Lynk.id, contohnya https://lynk.id/musa_abdl/nama-produk.' };
  if (/sample_url/.test(text)) return { code: 'VALIDATION_ERROR', message: 'Tautan contoh harus diawali https:// dan tanpa spasi.' };
  if (/price/.test(text)) return { code: 'VALIDATION_ERROR', message: 'Harga paling sedikit Rp1.000.' };
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  if (error.code === '23514') return { code: 'VALIDATION_ERROR', message: 'Ada isian yang belum benar. Periksa nama, kalimat singkat, dan isi produknya.' };
  return { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' };
}

export type StoreProduct = StoreProductRead & { image_url: string | null; cover_url: string | null };
export type StoreProductInput = Omit<StoreProductRead, 'id' | 'workspace_id' | 'slug' | 'is_published' | 'published_at' | 'created_at' | 'updated_at'>;

export async function listStoreProducts(): Promise<CrmResult<StoreProduct[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('store_products').select('*').eq('workspace_id', owner.data.workspaceId).order('sort_order').order('created_at', { ascending: false });
  if (error) return { success: false, error: storeError(error) };
  const address = (path: string | null) => (!path ? null : path.startsWith('produk/') ? `${WEBSITE_URL}/${path}` : supabase.storage.from(PORTFOLIO_BUCKET).getPublicUrl(path).data.publicUrl);
  return { success: true, data: (data ?? []).map((product) => ({ ...product, image_url: address(product.image_path), cover_url: address(product.cover_path) })) };
}

export async function saveStoreProduct(id: string | null, input: StoreProductInput): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const slug = productSlug(input.name);
  if (slug.length < 2) return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Nama produk perlu huruf atau angka.' } };
  // The database keeps the address of a product that was already published.
  const { error } = id
    ? await supabase.from('store_products').update({ ...input, slug }).eq('id', id)
    : await supabase.from('store_products').insert({ ...input, slug, workspace_id: owner.data.workspaceId });
  return error ? { success: false, error: storeError(error) } : { success: true, data: null };
}

export async function publishStoreProduct(id: string, published: boolean): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('store_products').update({ is_published: published }).eq('id', id);
  return error ? { success: false, error: storeError(error) } : { success: true, data: null };
}

export async function deleteStoreProduct(id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('store_products').delete().eq('id', id);
  return error ? { success: false, error: storeError(error) } : { success: true, data: null };
}
