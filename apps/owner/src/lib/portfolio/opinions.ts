/**
 * @file apps/owner/src/lib/portfolio/opinions.ts
 * @description Stars, thumbs and wishes from visitors. The owner reads them; the database refuses to change a rating or a visitor's words.
 */

import type { CrmResult, WorkFeedbackRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

export interface WorkScore { rating: number | null; count: number; likes: number; dislikes: number }
export type WorkFeedback = Pick<WorkFeedbackRead, 'id' | 'portfolio_item_id' | 'name' | 'message' | 'status' | 'created_at'>;
const PAGE = 1000;

export async function loadOpinions(): Promise<CrmResult<{ scores: Record<string, WorkScore>; feedback: WorkFeedback[] }>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const failed = { success: false, error: { code: 'DATABASE_ERROR', message: 'Nilai dan masukan pengunjung belum bisa dimuat. Coba lagi sebentar.' } } as const;
  const sums = new Map<string, { stars: number; count: number; likes: number; dislikes: number }>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from('work_ratings').select('portfolio_item_id, stars, vote').eq('workspace_id', owner.data.workspaceId).order('portfolio_item_id').order('visitor').range(from, from + PAGE - 1);
    if (error) return failed;
    for (const row of data) {
      const sum = sums.get(row.portfolio_item_id) ?? { stars: 0, count: 0, likes: 0, dislikes: 0 };
      if (row.stars) { sum.stars += row.stars; sum.count += 1; }
      if (row.vote === 1) sum.likes += 1; else if (row.vote === -1) sum.dislikes += 1;
      sums.set(row.portfolio_item_id, sum);
    }
    if (data.length < PAGE) break;
  }
  const { data, error } = await supabase.from('work_feedback').select('id, portfolio_item_id, name, message, status, created_at').eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false }).limit(300);
  if (error) return failed;
  const scores = Object.fromEntries([...sums].map(([id, { stars, count, likes, dislikes }]) => [id, { rating: count ? Math.round((stars / count) * 10) / 10 : null, count, likes, dislikes }]));
  return { success: true, data: { scores, feedback: data } };
}

export async function listNewFeedback(): Promise<CrmResult<Array<{ id: string; title: string; created_at: string }>>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const [feedback, works] = await Promise.all([
    supabase.from('work_feedback').select('id, portfolio_item_id, created_at').eq('workspace_id', owner.data.workspaceId).eq('status', 'NEW').order('created_at', { ascending: false }).limit(50),
    supabase.from('portfolio_items').select('id, title').eq('workspace_id', owner.data.workspaceId),
  ]);
  if (feedback.error || works.error) return { success: false, error: { code: 'DATABASE_ERROR', message: 'Masukan belum bisa dimuat.' } };
  const titles = new Map(works.data.map((work) => [work.id, work.title]));
  return { success: true, data: feedback.data.map((row) => ({ id: row.id, title: titles.get(row.portfolio_item_id) ?? 'karya', created_at: row.created_at })) };
}

export async function setFeedbackStatus(id: string, status: 'NEW' | 'DONE'): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('work_feedback').update({ status }).eq('id', id);
  return error ? { success: false, error: { code: 'DATABASE_ERROR', message: 'Belum tersimpan. Coba lagi sebentar.' } } : { success: true, data: null };
}

export async function deleteFeedback(id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('work_feedback').delete().eq('id', id);
  return error ? { success: false, error: { code: 'DATABASE_ERROR', message: 'Belum terhapus. Coba lagi sebentar.' } } : { success: true, data: null };
}
