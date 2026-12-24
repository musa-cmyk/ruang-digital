import { unstable_cache } from 'next/cache';
import type { PortfolioCategory } from '@ruang-digital/types';
import { callDatabase } from './database';

export interface Work { id: string; title: string; category: PortfolioCategory; summary: string; live_url: string | null; image: string; slug: string }
type Row = Omit<Work, 'image' | 'slug'> & { image_path: string };

const load = unstable_cache(async (): Promise<Work[]> => {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const rows = await callDatabase<Row[]>('get_public_portfolio', {});
  return rows.map(({ image_path, ...work }) => ({ ...work, slug: work.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), image: image_path.startsWith('karya/') ? `/${image_path}` : `${base}/storage/v1/object/public/portfolio/${image_path}` }));
}, ['portfolio-2'], { revalidate: 300 });

/** Works published from the control app. A failed refresh throws, so visitors keep the last good page. */
export async function getWorks(): Promise<Work[]> {
  try { return await load(); } catch (error) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error;
    console.error('portfolio_unavailable_at_build', error instanceof Error ? error.message : 'unknown');
    return [];
  }
}
