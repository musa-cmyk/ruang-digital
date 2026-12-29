import { unstable_cache } from 'next/cache';
import type { PriceRow } from '@ruang-digital/business';
import { callDatabase } from './database';

export type LivePrice = Omit<PriceRow, 'promo_from'>;
const load = unstable_cache(() => callDatabase<LivePrice[]>('get_public_prices', {}), ['harga-1'], { revalidate: 300 });

/** Prices set in the control app, promo included, for `priceBook`. A failed refresh throws, so visitors keep the last good page instead of an old price. */
export async function getPrices(): Promise<LivePrice[]> {
  try { return await load(); } catch (error) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error;
    console.error('prices_unavailable_at_build', error instanceof Error ? error.message : 'unknown');
    return [];
  }
}
