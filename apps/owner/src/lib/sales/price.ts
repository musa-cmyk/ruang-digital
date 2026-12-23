import type { ServicePricingType } from '@ruang-digital/types';
import { rupiah } from '@/lib/finance/format';

export const PRICING: Record<ServicePricingType, string> = { FIXED: 'Harga tetap', STARTING_FROM: 'Mulai dari', REQUEST_QUOTATION: 'Sesuai penawaran' };
export const priceLabel = (type: ServicePricingType, price: number | null) =>
  type === 'REQUEST_QUOTATION' || price === null ? 'Sesuai penawaran' : `${type === 'STARTING_FROM' ? 'Mulai ' : ''}${rupiah(price)}`;
