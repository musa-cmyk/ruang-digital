/** Shared by the control app and the website, so both always say the same about a promo. */
export interface PromoFields { price: number; promo_price: number | null; promo_from: string | null; promo_until: string | null }
export type PromoState = 'NONE' | 'SCHEDULED' | 'RUNNING' | 'ENDED';

/** `today` is a Jakarta date, YYYY-MM-DD. The last day still counts; without one the promo runs until it is taken off. */
export function promoState(product: PromoFields, today: string): PromoState {
  if (product.promo_price === null) return 'NONE';
  if (product.promo_until !== null && product.promo_until < today) return 'ENDED';
  return product.promo_from !== null && product.promo_from > today ? 'SCHEDULED' : 'RUNNING';
}

export const productSlug = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
export const lines = (text: string | null) => (text ?? '').split('\n').map((line) => line.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
