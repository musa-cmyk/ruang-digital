/**
 * @file packages/business/src/purchase.ts
 * @description Buying templates on the site: what someone gets for the ones he picked, and what it costs.
 */
import { findModel, TEMPLATE_CODES } from './models';
import type { PriceOf } from './prices';

/** Half of the shelf, whichever the buyer likes. */
export const HALF_COUNT = Math.floor(TEMPLATE_CODES.length / 2);
/** Loose pieces (buttons, menus, cards) that come with the packages. The files lie in BoxQu under these codes. */
export const COMPONENT_PACKS = { HALF: { code: 'X-1', count: 150 }, ALL: { code: 'X-2', count: 389 } } as const;

export type PurchaseTier = 'ONE' | 'HALF' | 'ALL';
export interface OrderLine { description: string; quantity: number; unit: string; unit_price: number }
export interface TemplateOrder { tier: PurchaseTier; /** What the key opens. */ codes: string[]; all: boolean; templates: number; components: number; price: number; title: string; /** Lines of the invoice. A second line of a description is printed small. */ items: OrderLine[] }
export const PAY_WAYS = ['QRIS', 'DANA', 'OVO', 'GOPAY', 'BANK'] as const;
export type PayWay = (typeof PAY_WAYS)[number];
export const isPayWay = (value: unknown): value is PayWay => PAY_WAYS.some((way) => way === value);

/** `pack` is the package someone chose himself. Without one he pays per template, until a package costs the same or less: then he gets the package. */
export function templateOrder(wanted: string[], pack: PurchaseTier, priceOf: PriceOf): TemplateOrder | null {
  const picked = TEMPLATE_CODES.filter((code) => wanted.includes(code));
  const half = priceOf('TEMPLATE-HALF').price, all = priceOf('TEMPLATE-ALL').price, sum = picked.reduce((total, code) => total + priceOf(code).price, 0);
  if (pack !== 'ALL' && picked.length === 0) return null;
  const fits = picked.length <= HALF_COUNT;
  const tier: PurchaseTier = pack === 'ALL' || all <= (fits ? Math.min(half, pack === 'HALF' ? Infinity : sum) : sum) ? 'ALL' : fits && (pack === 'HALF' || half <= sum) ? 'HALF' : 'ONE';
  if (tier === 'ALL') return { tier, codes: [COMPONENT_PACKS.ALL.code], all: true, templates: TEMPLATE_CODES.length, components: COMPONENT_PACKS.ALL.count, price: all, title: `Paket lengkap: ${TEMPLATE_CODES.length} template website dan ${COMPONENT_PACKS.ALL.count} komponen`,
    items: [{ description: `Paket lengkap\n${TEMPLATE_CODES.length} template website, ${COMPONENT_PACKS.ALL.count} komponen, dan template baru yang menyusul`, quantity: 1, unit: 'paket', unit_price: all }] };
  const list = picked.join(', ');
  if (tier === 'HALF') return { tier, codes: [...picked, COMPONENT_PACKS.HALF.code], all: false, templates: picked.length, components: COMPONENT_PACKS.HALF.count, price: half, title: `Paket pilihan: ${picked.length} template website dan ${COMPONENT_PACKS.HALF.count} komponen (${list})`,
    items: [{ description: `Paket pilihan\n${picked.length} template website dan ${COMPONENT_PACKS.HALF.count} komponen: ${list}`, quantity: 1, unit: 'paket', unit_price: half }] };
  return { tier, codes: picked, all: false, templates: picked.length, components: 0, price: sum, title: picked.length === 1 ? `Template website ${list} ${findModel(list)!.name}` : `${picked.length} template website (${list})`,
    items: picked.map((code) => ({ description: `Template ${findModel(code)!.name}\nKode ${code}`, quantity: 1, unit: 'template', unit_price: priceOf(code).price })) };
}
