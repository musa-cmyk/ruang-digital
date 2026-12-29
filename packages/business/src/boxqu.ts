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

/** A zip that only wraps other zips is a parcel: give back the zips inside. Any other file comes back as it is. */
export async function openParcel(file: File): Promise<File[]> {
  if (!/\.zip$/i.test(file.name)) return [file];
  const bytes = new Uint8Array(await file.arrayBuffer()), view = new DataView(bytes.buffer);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) return [file];
  const inside: { name: string; packed: boolean; from: number; size: number }[] = [];
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left -= 1) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) return [file];
    const nameSize = view.getUint16(at + 28, true), name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameSize)), head = view.getUint32(at + 42, true);
    if (/\.zip$/i.test(name) && !name.startsWith('__MACOSX')) inside.push({ name: name.split(/[\\/]/).pop()!, packed: view.getUint16(at + 10, true) === 8, from: head + 30 + view.getUint16(head + 26, true) + view.getUint16(head + 28, true), size: view.getUint32(at + 20, true) });
    at += 46 + nameSize + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  if (inside.length === 0) return [file];
  return Promise.all(inside.map(async ({ name, packed, from, size }) => {
    const part = new Blob([bytes.slice(from, from + size)]);
    return new File([packed ? await new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : part], name, { type: 'application/zip' });
  }));
}
