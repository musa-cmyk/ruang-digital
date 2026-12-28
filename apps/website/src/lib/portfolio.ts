import { unstable_cache } from 'next/cache';
import type { PortfolioCategory } from '@ruang-digital/types';
import { callDatabase } from './database';
import { SERVICES } from './services';

export interface Work { id: string; title: string; category: PortfolioCategory; summary: string; live_url: string | null; image: string; phone: string | null; slug: string; story_problem: string | null; story_built: string | null; story_result: string | null; is_free: boolean; rating: number | null; rating_count: number; likes: number }
type Row = Omit<Work, 'image' | 'phone' | 'slug'> & { image_path: string; phone_image_path?: string | null };

const load = unstable_cache(async (): Promise<Work[]> => {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const rows = await callDatabase<Row[]>('get_public_portfolio', {});
  const address = (path: string) => (path.startsWith('karya/') ? `/${path}` : `${base}/storage/v1/object/public/portfolio/${path}`);
  return rows.map(({ image_path, phone_image_path, ...work }) => ({ ...work, slug: work.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), image: address(image_path), phone: phone_image_path ? address(phone_image_path) : null }));
}, ['portfolio-5'], { revalidate: 300 });

/** Works published from the control app. A failed refresh throws, so visitors keep the last good page. */
export async function getWorks(): Promise<Work[]> {
  try { return await load(); } catch (error) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error;
    console.error('portfolio_unavailable_at_build', error instanceof Error ? error.message : 'unknown');
    return [];
  }
}

export const kindOf = (work: Work) => (work.category === 'android' ? 'Aplikasi Android' : SERVICES.find((service) => service.id === work.category)?.title);
export const askLink = (work: Work) => `/request?karya=${work.slug}&layanan=${work.category === 'android' ? 'lainnya' : work.category}`;
/** Pictures shipped with the site have a JPG of 1200×630 beside them, because chat apps do not all show WebP. */
export const shareImage = (work: Work) => (work.image.startsWith('/karya/') ? work.image.replace('/karya/', '/karya/bagikan/').replace(/\.webp$/, '.jpg') : null);
