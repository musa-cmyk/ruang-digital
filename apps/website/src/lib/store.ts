import { unstable_cache } from 'next/cache';
import type { StoreAudience, StoreCoverArt, StoreCoverColor } from '@ruang-digital/types';
import { callDatabase } from './database';

export interface Product {
  slug: string; name: string; tagline: string; audience: StoreAudience; cover_art: StoreCoverArt; cover_color: StoreCoverColor; cover: string | null; image: string | null;
  price: number; promo_price: number | null; promo_until: string | null; buy_url: string | null; sample_url: string | null; receives: string; needs: string | null; limits: string | null;
}

const load = unstable_cache(async (): Promise<Product[]> => {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const rows = await callDatabase<Array<Omit<Product, 'image' | 'cover'> & { image_path: string | null; cover_path: string | null }>>('get_public_products', {});
  const address = (path: string | null) => (!path ? null : path.startsWith('produk/') ? `/${path}` : `${base}/storage/v1/object/public/portfolio/${path}`);
  return rows.map(({ image_path, cover_path, ...product }) => ({ ...product, image: address(image_path), cover: address(cover_path) }));
}, ['store-2'], { revalidate: 300 });

/** Products published from the control app. A failed refresh throws, so visitors keep the last good page. */
export async function getProducts(): Promise<Product[]> {
  try { return await load(); } catch (error) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error;
    console.error('store_unavailable_at_build', error instanceof Error ? error.message : 'unknown');
    return [];
  }
}

export const rupiah = (amount: number) => `Rp${Number(amount).toLocaleString('id-ID')}`;
export const promoEnd = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(date));
