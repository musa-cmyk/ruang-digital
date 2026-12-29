/**
 * @file packages/business/src/boxqu.ts
 * @description BoxQu, the store room: reading file names, and what a key costs.
 */
import { findModel, TEMPLATE_CODES } from './models';
import { TEMPLATE_PRICES } from './pricing';

export const BOX_KINDS = [
  { id: 'TEMPLATE', name: 'Template website', letter: 'W' },
  { id: 'UNDANGAN', name: 'Undangan', letter: 'U' },
  { id: 'JURNAL', name: 'Buku dan jurnal', letter: 'J' },
  { id: 'APLIKASI', name: 'Aplikasi', letter: 'A' },
  { id: 'LAINNYA', name: 'Lainnya', letter: 'X' },
] as const;
export type BoxKind = (typeof BOX_KINDS)[number]['id'];
export const BOX_FILE_BYTES = 50 * 1024 * 1024;
export const BOX_CODE = /^[A-Z]{1,4}-[0-9]{1,5}$/;

/** "W-5 Rumah Makan.zip" is template W-5. A file without a code gets the next free one of its kind. */
export function readBoxFile(fileName: string, kind: BoxKind, taken: string[]): { code: string; title: string; kind: BoxKind; extension: string } | null {
  const parts = /^(.+)\.([A-Za-z0-9]{1,8})$/.exec(fileName.trim());
  if (!parts) return null;
  const coded = /^([A-Za-z]{1,4}-\d{1,5})(?:[\s_-]+(.*))?$/.exec(parts[1]!);
  const code = coded?.[1]!.toUpperCase() ?? nextBoxCode(kind, taken);
  const model = TEMPLATE_CODES.includes(code) ? findModel(code) : undefined;
  const title = (model?.name ?? (coded ? coded[2] ?? '' : parts[1]!)).replace(/[_\s]+/g, ' ').trim().slice(0, 80);
  return { code, title: title.length >= 2 ? title : code, kind: model ? 'TEMPLATE' : kind, extension: parts[2]!.toLowerCase() };
}

export function nextBoxCode(kind: BoxKind, taken: string[]): string {
  const letter = BOX_KINDS.find((item) => item.id === kind)!.letter;
  const highest = [...taken, ...TEMPLATE_CODES].reduce((most, code) => { const [head, number] = code.split('-'); return head === letter ? Math.max(most, Number(number)) : most; }, 0);
  return `${letter}-${highest + 1}`;
}

/** The cheapest of the three template prices that covers this choice. */
export function boxKeyPrice(templates: number): number {
  const half = Math.floor(TEMPLATE_CODES.length / 2);
  return templates <= 0 ? 0 : templates > half ? TEMPLATE_PRICES.all : Math.min(templates * TEMPLATE_PRICES.one, TEMPLATE_PRICES.half);
}
