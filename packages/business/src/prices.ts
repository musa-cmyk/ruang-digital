/**
 * @file packages/business/src/prices.ts
 * @description Everything with a price the OWNER can set in the control app. The amounts here are what applies until he sets something else.
 */
import { INVITATION_PLANS } from './invitation';
import { findModel, TEMPLATE_CODES } from './models';
import { FIXED_PRICES, STARTING_PRICES, TEMPLATE_PRICES } from './pricing';
import { promoState } from './store';

export interface PriceRow { code: string; price: number; promo_price: number | null; promo_from: string | null; promo_until: string | null }
/** `was`: the usual price, only while a promo runs. */
export interface Price { price: number; was: number | null; until: string | null }
export type PriceOf = (code: string) => Price;
export type PriceGroupId = 'paket' | 'template' | 'undangan' | 'jasa';
export interface PriceItem { code: string; name: string; price: number; about?: string }

export const PRICE_GROUPS: Array<{ id: PriceGroupId; name: string; items: PriceItem[] }> = [
  { id: 'paket', name: 'Paket template', items: [
    { code: 'TEMPLATE-HALF', name: 'Pilih separuh koleksi', price: TEMPLATE_PRICES.half },
    { code: 'TEMPLATE-ALL', name: 'Semua template', price: TEMPLATE_PRICES.all },
  ] },
  { id: 'template', name: 'Template satuan', items: [
    { code: 'TEMPLATE-ONE', name: 'Harga umum', price: TEMPLATE_PRICES.one, about: 'Untuk semua template yang tidak punya harga sendiri' },
    ...TEMPLATE_CODES.map((code) => ({ code, name: findModel(code)!.name, price: TEMPLATE_PRICES.one })),
  ] },
  { id: 'undangan', name: 'Undangan digital', items: INVITATION_PLANS.filter((plan) => plan.price > 0).map((plan) => ({ code: `UNDANGAN-${plan.id}`, name: plan.name, price: plan.price, about: [plan.from && 'Harga mulai', !plan.open && 'Belum dibuka'].filter(Boolean).join(', ') || undefined })) },
  { id: 'jasa', name: 'Jasa pembuatan', items: [...FIXED_PRICES.map((line) => ({ line, about: line.unit })), ...STARTING_PRICES.map((line) => ({ line, about: 'Harga mulai' }))].map(({ line, about }) => ({ code: `JASA-${line.art.toUpperCase()}`, name: line.name, price: line.price, about })) },
];
const USUAL = new Map(PRICE_GROUPS.flatMap((group) => group.items.map((item) => [item.code, item.price] as const)));
export const isPriceCode = (code: string) => USUAL.has(code);

/** What each thing costs now. Hand in rows whose promo runs today; a template without a row costs the same as `TEMPLATE-ONE`. */
export function priceBook(rows: Array<Omit<PriceRow, 'promo_from'>>): PriceOf {
  const set = new Map(rows.map((row) => [row.code, row]));
  const read = (code: string): Price => {
    const row = set.get(code);
    if (!row) return code !== 'TEMPLATE-ONE' && (TEMPLATE_CODES.includes(code) || !USUAL.has(code)) ? read('TEMPLATE-ONE') : { price: USUAL.get(code)!, was: null, until: null };
    return row.promo_price === null ? { price: Number(row.price), was: null, until: null } : { price: Number(row.promo_price), was: Number(row.price), until: row.promo_until };
  };
  return read;
}

/** Rows as they count today: a promo that has not started or is over is left out. */
export const rowsToday = (rows: PriceRow[], today: string): PriceRow[] => rows.map((row) => (promoState(row, today) === 'RUNNING' ? row : { ...row, promo_price: null, promo_from: null, promo_until: null }));

/** The cheapest way to buy these templates: one by one, as half of the collection, or as all of it. */
export function templatesPrice(codes: string[], priceOf: PriceOf): number {
  if (codes.length === 0) return 0;
  const half = Math.floor(TEMPLATE_CODES.length / 2);
  return Math.min(codes.reduce((sum, code) => sum + priceOf(code).price, 0), codes.length <= half ? priceOf('TEMPLATE-HALF').price : Infinity, priceOf('TEMPLATE-ALL').price);
}

/** The lowest price among all templates, and whether they differ. */
export function cheapestTemplate(priceOf: PriceOf): Price & { from: boolean } {
  const all = TEMPLATE_CODES.map(priceOf), low = all.reduce((best, item) => (item.price < best.price ? item : best));
  return { ...low, from: all.some((item) => item.price !== low.price) };
}

/** A percentage off, in whole thousands. Null when there is nothing left to take off. */
export function discounted(price: number, percent: number): number | null {
  const promo = Math.max(1000, Math.floor((price * (100 - percent)) / 100 / 1000) * 1000);
  return promo < price ? promo : null;
}

/** The rows for one promo over whole groups. A template without its own price follows the general one, so it needs no row. */
export function promoRows(groups: PriceGroupId[], percent: number, from: string | null, until: string | null, rows: PriceRow[]): PriceRow[] {
  const set = new Map(rows.map((row) => [row.code, row]));
  return PRICE_GROUPS.filter((group) => groups.includes(group.id)).flatMap((group) => group.items).filter((item) => set.has(item.code) || !TEMPLATE_CODES.includes(item.code)).flatMap((item) => {
    const price = Number(set.get(item.code)?.price ?? item.price), promo_price = discounted(price, percent);
    return promo_price === null ? [] : [{ code: item.code, price, promo_price, promo_from: from, promo_until: until }];
  });
}
