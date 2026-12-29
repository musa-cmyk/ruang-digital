import type { AttentionItem } from './attention';

/** Per menu address: how many things wait there, and what is still missing before the menu works fully. */
export interface MenuStatus { counts: Record<string, number>; gaps: Record<string, string>; total: number }
export const NO_STATUS: MenuStatus = { counts: {}, gaps: {}, total: 0 };

/** Every waiting thing belongs to one menu: the one with the longest matching address. Tasks have a menu of their own. */
export function menuCounts(items: Array<Pick<AttentionItem, 'kind' | 'href'>>, menus: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const path = item.kind === 'task' ? '/projects/tasks' : item.href.split(/[?#]/)[0]!;
    const menu = menus.filter((href) => path === href || path.startsWith(`${href}/`)).sort((a, b) => b.length - a.length)[0];
    if (menu) counts[menu] = (counts[menu] ?? 0) + 1;
  }
  return counts;
}

export interface Setup { services: number | null; missingFiles: string[] | null; productsWithoutLink: number | null; payable: boolean | null; devices: number | null }
/** Null means it could not be read: then nothing is claimed. */
export function menuGaps(setup: Setup): Record<string, string> {
  const gaps: Record<string, string> = {}, { missingFiles: files } = setup;
  if (setup.services === 0) gaps['/sales/services'] = 'Belum ada layanan yang diisi.';
  if (files && files.length > 0) gaps['/sales/boxqu'] = files.length > 6 ? `${files.length} berkas belum diunggah.` : `Berkasnya belum ada: ${files.join(', ')}.`;
  if (setup.productsWithoutLink) gaps['/sales/store'] = `${setup.productsWithoutLink} produk belum punya tautan beli.`;
  if (setup.payable === false) gaps['/settings'] = 'Belum ada rekening, QRIS, atau e-wallet untuk menerima pembayaran.';
  else if (setup.devices === 0) gaps['/settings'] = 'Notifikasi belum dinyalakan di perangkat mana pun.';
  return gaps;
}
