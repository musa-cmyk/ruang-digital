/**
 * @file packages/business/src/qris.ts
 * @description Reads the text inside a merchant's own (static) QRIS code. The text is stored and drawn again unchanged.
 */

export interface QrisMerchant { name: string; city: string }

/** Pairs of a two-digit tag, a two-digit length and that many characters; null when the lengths do not add up. */
function fields(text: string): Map<string, string> | null {
  const found = new Map<string, string>();
  for (let at = 0; at < text.length;) {
    const size = Number(text.slice(at + 2, at + 4));
    if (!/^\d{4}$/.test(text.slice(at, at + 4)) || at + 4 + size > text.length) return null;
    found.set(text.slice(at, at + 2), text.slice(at + 4, at + 4 + size));
    at += 4 + size;
  }
  return found;
}

/** CRC-16/CCITT-FALSE over everything up to the checksum itself. */
export function qrisChecksum(text: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** The merchant behind a reusable Indonesian QRIS code, or null when the text is not one. A one-time code with an amount is refused. */
export function readQris(payload: string): QrisMerchant | null {
  const text = payload.trim();
  if (text.length > 512 || !text.startsWith('000201') || qrisChecksum(text.slice(0, -4)) !== text.slice(-4).toUpperCase()) return null;
  const all = fields(text);
  if (!all || all.get('01') !== '11' || all.has('54') || all.get('53') !== '360' || all.get('58') !== 'ID') return null;
  if (!fields(all.get('51') ?? '')?.get('00')?.includes('QRIS')) return null;
  const name = all.get('59')?.trim(), city = all.get('60')?.trim() ?? '';
  return name && name.length >= 2 ? { name, city } : null;
}
