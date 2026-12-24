/**
 * @file apps/owner/src/lib/portfolio/service.ts
 * @description Works shown on the public website. The database refuses to publish without a picture and permission.
 */

import type { CrmError, CrmResult, PortfolioCategory, PortfolioItemRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { WEBSITE_URL } from '../finance/format';
import { createClient } from '../supabase/server';

export const PORTFOLIO_BUCKET = 'portfolio';

function portfolioError(error: { message?: string; code?: string }): CrmError {
  const text = error.message ?? '';
  if (/ready_to_publish/.test(text)) return { code: 'CONFLICT', message: 'Karya butuh gambar dan izin pemiliknya sebelum bisa tampil di situs.' };
  if (/live_url/.test(text)) return { code: 'VALIDATION_ERROR', message: 'Alamat karya harus diawali https:// dan tanpa spasi.' };
  if (/project_id_key/.test(text)) return { code: 'CONFLICT', message: 'Proyek ini sudah ada di portofolio.' };
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  if (error.code === '23514') return { code: 'VALIDATION_ERROR', message: 'Ada isian yang belum benar. Periksa judul dan ceritanya.' };
  return { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' };
}

export type PortfolioItem = PortfolioItemRead & { image_url: string | null };

export async function listPortfolio(): Promise<CrmResult<PortfolioItem[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('portfolio_items').select('*').eq('workspace_id', owner.data.workspaceId).order('is_featured', { ascending: false }).order('created_at', { ascending: false });
  if (error) return { success: false, error: portfolioError(error) };
  return { success: true, data: (data ?? []).map((item) => ({ ...item, image_url: !item.image_path ? null : item.image_path.startsWith('karya/') ? `${WEBSITE_URL}/${item.image_path}` : supabase.storage.from(PORTFOLIO_BUCKET).getPublicUrl(item.image_path).data.publicUrl })) };
}

export interface PortfolioInput { projectId: string | null; title: string; category: PortfolioCategory; summary: string; liveUrl: string | null; imagePath: string | null; clientAllowed: boolean }

export async function savePortfolio(id: string | null, input: PortfolioInput): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const values = { title: input.title.trim(), category: input.category, summary: input.summary.trim(), live_url: input.liveUrl?.trim() || null, image_path: input.imagePath, client_allowed: input.clientAllowed };
  const { error } = id
    ? await supabase.from('portfolio_items').update(values).eq('id', id)
    : await supabase.from('portfolio_items').insert({ ...values, workspace_id: owner.data.workspaceId, project_id: input.projectId });
  return error ? { success: false, error: portfolioError(error) } : { success: true, data: null };
}

export async function publishPortfolio(id: string, published: boolean): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('portfolio_items').update({ is_published: published }).eq('id', id);
  return error ? { success: false, error: portfolioError(error) } : { success: true, data: null };
}

export async function featurePortfolio(id: string, featured: boolean): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('portfolio_items').update({ is_featured: featured }).eq('id', id);
  return error ? { success: false, error: portfolioError(error) } : { success: true, data: null };
}

export async function deletePortfolio(id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('portfolio_items').delete().eq('id', id);
  return error ? { success: false, error: portfolioError(error) } : { success: true, data: null };
}
