import type { PublicInvoice } from './invoice';
import { SITE } from './site';

/** Letter widths of Helvetica and Helvetica Bold, from space to ~, so amounts can end at the right edge without a font file or a library. */
const REGULAR = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
const BOLD = '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'.split(' ').map(Number);
const wide = (text: string, size: number, bold: boolean) => [...text].reduce((sum, letter) => sum + ((bold ? BOLD : REGULAR)[letter.charCodeAt(0) - 32] ?? 556), 0) * size / 1000;
/** Only letters the built-in font has: é stays, an emoji goes. */
const plain = (text: string) => text.normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').replace(/[^\x20-\x7e\xa1-\xff]/g, '').trim();
const quoted = (text: string) => text.replace(/[\\()]/g, '\\$&').replace(/[\x80-\xff]/g, (letter) => `\\${letter.charCodeAt(0).toString(8)}`);
const rupiah = (amount: number) => `Rp${Math.round(Number(amount)).toLocaleString('id-ID')}`;
const day = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));

const LEFT = 56, RIGHT = 539, NAVY = '0.043 0.071 0.125', LIME = '0.639 1 0.247', SLATE = '0.29 0.333 0.408';

/** One A4 page, or more when there are many lines. */
export function invoicePdf(invoice: PublicInvoice): Uint8Array<ArrayBuffer> {
  const pages: string[] = [];
  let out = '', y = 0;
  const say = (text: string, x: number, at: number, size = 10, { bold = false, color = NAVY, end = false } = {}) => { const words = plain(text); out += `BT /${bold ? 'B' : 'R'} ${size} Tf ${color} rg ${(end ? x - wide(words, size, bold) : x).toFixed(2)} ${at.toFixed(2)} Td (${quoted(words)}) Tj ET\n`; };
  const box = (x: number, at: number, width: number, height: number, color: string) => { out += `${color} rg ${x} ${at.toFixed(2)} ${width} ${height} re f\n`; };
  const fold = (text: string, width: number, size: number, bold = false) => plain(text).split(' ').reduce<string[]>((lines, word) => { const last = lines.at(-1)!, longer = last ? `${last} ${word}` : word; if (wide(longer, size, bold) <= width) lines[lines.length - 1] = longer; else lines.push(word); return lines; }, ['']);
  const page = () => { if (out) pages.push(out); out = ''; y = 780; };
  const room = (needed: number) => { if (y - needed < 60) page(); };
  const credited = Number(invoice.credited ?? 0), paid = Number(invoice.paid), left = Number(invoice.total) - paid - credited, settled = invoice.status === 'ISSUED' && left <= 0;

  page();
  box(0, 792, 595, 50, NAVY); box(LEFT, 810, 14, 14, LIME);
  say(SITE.name, LEFT + 24, 812, 14, { bold: true, color: '1 1 1' });
  y = 738;
  say('Invoice', LEFT, y, 28, { bold: true });
  const stamp = invoice.status === 'VOID' ? 'Dibatalkan' : settled ? 'Lunas' : 'Belum lunas', size = wide(stamp, 12, true) + 28;
  box(RIGHT - size, y - 5, size, 27, settled ? LIME : '0.898 0.906 0.922'); say(stamp, RIGHT - 14, y + 4, 12, { bold: true, end: true });
  if (invoice.invoice_number.startsWith('UJI-')) { y -= 22; say('Uji coba. Bukan tagihan dan tidak perlu dibayar.', LEFT, y, 10, { color: SLATE }); }
  y -= 40;
  for (const [at, label, value] of [[LEFT, 'Nomor', invoice.invoice_number], [LEFT + 165, 'Tanggal', day(invoice.issued_at)], [LEFT + 330, 'Untuk', invoice.client_name]] as const) {
    say(label, at, y, 9, { color: SLATE }); fold(value, 150, 11, true).slice(0, 3).forEach((line, index) => say(line, at, y - 16 - index * 14, 11, { bold: true }));
  }
  y -= 78;
  say('Yang dibeli', LEFT, y, 9, { color: SLATE }); say('Jumlah', RIGHT, y, 9, { color: SLATE, end: true }); y -= 8; box(LEFT, y, RIGHT - LEFT, 1.5, NAVY); y -= 20;
  for (const item of invoice.items) {
    const lines = fold(item.description, 350, 10.5), several = Number(item.quantity) !== 1;
    room(lines.length * 15 + 24);
    lines.forEach((line, index) => { say(line, LEFT, y - index * 15, 10.5); });
    say(rupiah(item.total), RIGHT, y, 10.5, { bold: true, end: true });
    y -= (lines.length - 1) * 15;
    if (several) { y -= 14; say(`${Number(item.quantity).toLocaleString('id-ID')} ${item.unit} x ${rupiah(item.unit_price)}`, LEFT, y, 9, { color: SLATE }); }
    y -= 13; box(LEFT, y, RIGHT - LEFT, .6, '0.8 0.82 0.86'); y -= 20;
  }
  room(110);
  const sums: Array<[string, number]> = [['Total', Number(invoice.total)], ...(credited > 0 ? [['Nota kredit', -credited] as [string, number]] : []), ...(paid > 0 ? [['Sudah dibayar', paid] as [string, number]] : []), ...(!settled && invoice.status === 'ISSUED' && paid > 0 ? [['Sisa', left] as [string, number]] : [])];
  sums.forEach(([label, amount], index) => { say(label, 350, y, index ? 10.5 : 13, { bold: !index }); say(rupiah(amount), RIGHT, y, index ? 10.5 : 13, { bold: true, end: true }); y -= index ? 18 : 22; });
  if (invoice.notes) { y -= 12; const notes = invoice.notes.split('\n').flatMap((line) => fold(line, RIGHT - LEFT, 9.5)); for (const line of notes) { room(14); say(line, LEFT, y, 9.5, { color: SLATE }); y -= 14; } }
  // No address or phone number: this file can end up anywhere.
  box(LEFT, 58, RIGHT - LEFT, .6, '0.8 0.82 0.86'); say(`Diterbitkan oleh ${SITE.name}, ${SITE.owner}`, LEFT, 42, 9, { color: SLATE }); say(SITE.url.replace(/^https?:\/\//, ''), RIGHT, 42, 9, { color: SLATE, end: true });
  pages.push(out);

  const parts = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${pages.map((_, index) => `${5 + index * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    ...pages.flatMap((content, index) => [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${6 + index * 2} 0 R >>`, `<< /Length ${content.length} >>\nstream\n${content}endstream`])];
  let file = '%PDF-1.4\n';
  const places = parts.map((part, index) => { const at = file.length; file += `${index + 1} 0 obj\n${part}\nendobj\n`; return at; });
  const table = file.length;
  file += `xref\n0 ${parts.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${parts.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  // Everything above is plain ASCII, so one letter is one byte.
  return new TextEncoder().encode(file);
}
