/**
 * @file packages/business/src/invoice-pdf.ts
 * @description The invoice as one PDF file, the same for the buyer on the site and for the owner. Written by hand, so it needs no font file and no library.
 */

export interface SheetItem { /** A second line is printed small. */ description: string; quantity: number; unit: string; unit_price: number; total: number }
export interface InvoiceSheet {
  number: string | null; status: 'DRAFT' | 'ISSUED' | 'VOID'; practice: boolean; issued_at: string | null; due_date: string | null; notes: string | null;
  items: SheetItem[]; /** Already taken off `total`. */ discount: number; total: number; paid: number; credited: number;
  client: { name: string; phone?: string | null; email?: string | null; address?: string | null };
  business: { name: string; phone?: string | null; email?: string | null; address?: string | null; tax_id?: string | null };
  payments: Array<{ way: string; paid_at: string; amount: number }>;
  bank: { bank_name: string; account_number: string; account_holder_name: string } | null;
  wallets: Array<{ name: string; number: string; holder_name: string }>;
  /** The code as squares: `size` units wide, one "Mx yh1v1h-1z" per dark square. */
  qris: { size: number; path: string; name: string } | null;
  /** RECEIPT: proof that the down payment arrived and the work starts. It asks for nothing. */
  kind?: 'INVOICE' | 'RECEIPT';
  tax?: number;
  /** `link` is the page where the client follows the work. */
  project?: { number: string; name: string; start?: string | null; deadline?: string | null; link?: string | null; promises?: string[] } | null;
  /** Where the client pays and sees this invoice. */
  link: string | null; site: string; signer: string;
  logo: { door: string; leaf: string; words: string; dot: { x: number; y: number; r: number } };
}

/** Letter widths of Helvetica and Helvetica Bold, from space to ~, so amounts can end at the right edge without a font file or a library. */
const REGULAR = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
const BOLD = '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'.split(' ').map(Number);
const wide = (text: string, size: number, bold: boolean) => [...text].reduce((sum, letter) => sum + ((bold ? BOLD : REGULAR)[letter.charCodeAt(0) - 32] ?? 556), 0) * size / 1000;
/** Only letters the built-in font has: é stays, an emoji goes. */
const plain = (text: string) => text.normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').replace(/[^\x20-\x7e\xa1-\xff]/g, '').trim();
const quoted = (text: string) => text.replace(/[\\()]/g, '\\$&').replace(/[\x80-\xff]/g, (letter) => `\\${letter.charCodeAt(0).toString(8)}`);
const rupiah = (amount: number) => `${amount < 0 ? '-' : ''}Rp${Math.round(Math.abs(Number(amount))).toLocaleString('id-ID')}`;
const day = (value: string) => new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));
/** "+6281234567890" becomes "0812-3456-7890". */
export const localPhone = (value: string) => { const digits = value.replace(/\D/g, '').replace(/^62/, '0'); return /^08\d{8,11}$/.test(digits) ? digits.replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3') : value; };
const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));
export const PAY_WAY_NAME: Record<string, string> = { QRIS: 'QRIS', DANA: 'DANA', OVO: 'OVO', GOPAY: 'GoPay', BANK: 'Transfer bank', BANK_TRANSFER: 'Transfer bank', E_WALLET: 'E-wallet atau QRIS', CASH: 'Tunai', GATEWAY: 'Midtrans', OTHER: 'Lainnya' };

const LEFT = 48, RIGHT = 547, FLOOR = 56, NAVY = '0.043 0.071 0.125', LIME = '0.659 0.973 0.263', SLATE = '0.29 0.333 0.408', WHITE = '1 1 1', MIST = '0.957 0.961 0.973', LINE = '0.8 0.82 0.86', PALE = '0.78 0.82 0.88';

/** Moves, lines and curves of an SVG path, written for PDF. Only the absolute commands the logo uses. */
function trace(path: string): string {
  let x = 0, y = 0;
  return (path.match(/[MLHVCZ][^MLHVCZ]*/g) ?? []).map((part) => {
    const kind = part[0]!, n = (part.slice(1).match(/-?[\d.]+/g) ?? []).map(Number);
    if (kind === 'Z') return 'h';
    if (kind === 'H') { x = n[0]!; return `${x} ${y} l`; }
    if (kind === 'V') { y = n[0]!; return `${x} ${y} l`; }
    const step = kind === 'C' ? 6 : 2, rows: string[] = [];
    for (let at = 0; at + step <= n.length; at += step) { const row = n.slice(at, at + step); x = row[step - 2]!; y = row[step - 1]!; rows.push(`${row.join(' ')} ${kind === 'C' ? 'c' : kind === 'M' && at === 0 ? 'm' : 'l'}`); }
    return rows.join(' ');
  }).join(' ');
}

/** One A4 page, or more when there are many lines. */
export function invoicePdf(sheet: InvoiceSheet): Uint8Array<ArrayBuffer> {
  const pages: string[] = [], links: Array<{ page: number; rect: string; to: string }> = [];
  let out = '', y = 0;
  const say = (text: string, x: number, at: number, size = 9.5, { bold = false, color = NAVY, end = false, middle = false } = {}) => { const words = plain(text), width = wide(words, size, bold); out += `BT /${bold ? 'B' : 'R'} ${size} Tf ${color} rg ${(end ? x - width : middle ? x - width / 2 : x).toFixed(2)} ${at.toFixed(2)} Td (${quoted(words)}) Tj ET\n`; };
  const box = (x: number, at: number, width: number, height: number, color: string) => { out += `${color} rg ${x.toFixed(2)} ${at.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re f\n`; };
  const fold = (text: string, width: number, size: number, bold = false) => plain(text).split(' ').reduce<string[]>((lines, word) => { const last = lines.at(-1)!, longer = last ? `${last} ${word}` : word; if (wide(longer, size, bold) <= width) lines[lines.length - 1] = longer; else lines.push(word); return lines; }, ['']);
  const { door, leaf, words, dot } = sheet.logo, k = dot.r * 0.5523;
  /** The logo keeps its own measures; `scale` turns them into points. */
  const draw = (x: number, top: number, scale: number, color: string, all: boolean) => {
    out += `q ${scale} 0 0 ${-scale} ${(x - 150 * scale).toFixed(2)} ${(top + 429 * scale).toFixed(2)} cm ${color} rg ${trace(door)} f ${LIME} rg ${trace(leaf)} f ${all ? `${color} rg ${trace(words)} f* ${LIME} rg ${dot.x + dot.r} ${dot.y} m ${dot.x + dot.r} ${dot.y + k} ${dot.x + k} ${dot.y + dot.r} ${dot.x} ${dot.y + dot.r} c ${dot.x - k} ${dot.y + dot.r} ${dot.x - dot.r} ${dot.y + k} ${dot.x - dot.r} ${dot.y} c ${dot.x - dot.r} ${dot.y - k} ${dot.x - k} ${dot.y - dot.r} ${dot.x} ${dot.y - dot.r} c ${dot.x + k} ${dot.y - dot.r} ${dot.x + dot.r} ${dot.y - k} ${dot.x + dot.r} ${dot.y} c f` : ''} Q\n`;
  };
  const next = () => { pages.push(out); out = ''; y = 790; };
  /** Starts a new page when what follows does not fit. */
  const room = (needed: number) => { if (y - needed >= FLOOR) return false; next(); return true; };

  const left = Number(sheet.total) - Number(sheet.paid) - Number(sheet.credited), settled = sheet.status === 'ISSUED' && left <= 0, receipt = sheet.kind === 'RECEIPT', open = sheet.status === 'ISSUED' && left > 0 && !receipt, project = sheet.project ?? null;
  const { business, client } = sheet;

  // Who sends it, and which invoice this is.
  box(0, 666, 595, 176, NAVY); box(0, 656, 595, 10, LIME);
  draw(LEFT, 812, 0.1, WHITE, true);
  say('Rincian kontak', LEFT, 742, 11, { bold: true, color: WHITE });
  [business.phone && `WhatsApp: ${localPhone(business.phone)}`, business.email && `Email: ${business.email}`, business.address && `Alamat: ${business.address}`, business.tax_id && `NPWP: ${business.tax_id}`, `Situs: ${sheet.site}`].filter((line): line is string => Boolean(line)).forEach((line, index) => say(fold(line, 270, 9)[0]!, LEFT, 727 - index * 13, 9, { color: PALE }));
  say(receipt ? 'TANDA TERIMA' : 'INVOICE', RIGHT, 784, receipt ? 27 : 32, { bold: true, color: WHITE, end: true });
  say(sheet.number ? `No: ${sheet.number}` : 'Belum diterbitkan', RIGHT, 764, 11.5, { bold: true, color: LIME, end: true });
  [['Tanggal', sheet.issued_at], receipt ? ['Perkiraan selesai', project?.deadline ?? null] : ['Jatuh tempo', sheet.due_date]].forEach(([label, value], index) => { say(label!, RIGHT, 740 - index * 32, 9.5, { bold: true, color: WHITE, end: true }); say(value ? day(value) : 'Belum ditentukan', RIGHT, 727 - index * 32, 9, { color: PALE, end: true }); });
  y = 624;
  if (sheet.practice || sheet.status !== 'ISSUED') {
    const warning = sheet.practice ? 'Uji coba. Bukan tagihan dan tidak perlu dibayar.' : sheet.status === 'DRAFT' ? 'Draft. Belum menjadi tagihan resmi.' : 'Invoice ini sudah dibatalkan dan tidak perlu dibayar.';
    box(LEFT, y - 10, RIGHT - LEFT, 24, '1 0.949 0.839'); say(warning, LEFT + 12, y - 2, 9.5, { bold: true, color: '0.573 0.251 0.055' }); y -= 40;
  }

  // Who it is for, and the one number that matters.
  say('Kepada', LEFT, y, 9.5, { color: SLATE });
  const top = y, name = fold(client.name, 280, 15, true).slice(0, 2);
  y -= 18; name.forEach((line) => { say(line, LEFT, y, 15, { bold: true }); y -= 17; });
  for (const line of [client.phone && localPhone(client.phone), client.email, client.address].filter((text): text is string => Boolean(text)).flatMap((text) => fold(text, 280, 9).slice(0, 2))) { say(line, LEFT, y + 1, 9, { color: SLATE }); y -= 13; }
  const amount = sheet.status === 'VOID' ? 0 : receipt ? Number(sheet.paid) : settled ? Number(sheet.paid) || Number(sheet.total) : left;
  say(receipt ? (left > 0 ? 'Uang muka diterima' : 'Pembayaran diterima') : settled ? 'Sudah dibayar' : 'Jumlah yang harus dibayar', RIGHT, top, 9.5, { color: SLATE, end: true });
  say(rupiah(amount), RIGHT, top - 25, 24, { bold: true, end: true });
  const stamp = sheet.status === 'VOID' ? 'Dibatalkan' : sheet.status === 'DRAFT' ? 'Draft' : receipt ? 'Diterima' : settled ? 'Lunas' : Number(sheet.paid) > 0 ? 'Dibayar sebagian' : 'Belum lunas', size = wide(stamp, 10, true) + 22;
  box(RIGHT - size, top - 53, size, 19, settled || receipt ? LIME : '0.898 0.906 0.922'); say(stamp, RIGHT - 11, top - 47, 10, { bold: true, end: true });
  y = Math.min(y, top - 58) - 32;
  if (project) {
    const facts: Array<[string, string]> = [['Project', project.name], ['Nomor', project.number], ...(receipt && project.start ? [['Mulai dikerjakan', date(project.start)] as [string, string]] : [])], columns = [LEFT + 12, 318, 432];
    y += 12; box(LEFT, y - 30, RIGHT - LEFT, 44, MIST); box(LEFT, y - 30, 3, 44, LIME);
    facts.forEach(([label, value], index) => { say(label, columns[index]!, y, 8.5, { color: SLATE }); say(fold(value, index ? 108 : 250, 10.5, true)[0]!, columns[index]!, y - 16, 10.5, { bold: true }); });
    y -= 62;
  }

  // What was bought.
  const UNIT = 372, COUNT = 412, TOTAL = 446;
  const head = () => { box(LEFT, y - 8, TOTAL - LEFT, 26, NAVY); box(TOTAL, y - 8, RIGHT - TOTAL, 26, LIME); say('Keterangan', LEFT + 12, y + 1, 10, { bold: true, color: WHITE }); say('Harga satuan', UNIT, y + 1, 10, { color: WHITE, end: true }); say('Jumlah', COUNT, y + 1, 10, { color: WHITE, middle: true }); say('Total', RIGHT - 12, y + 1, 10, { bold: true, end: true }); y -= 8; };
  room(80); head();
  sheet.items.forEach((item, index) => {
    const [first = '', ...rest] = item.description.split('\n'), title = fold(first, 230, 10.5, true), more = rest.flatMap((line) => fold(line, 230, 8.5)).filter(Boolean), height = 22 + title.length * 13 + more.length * 11;
    if (room(height)) head();
    if (index % 2) box(LEFT, y - height, RIGHT - LEFT, height, MIST);
    let at = y - 20; title.forEach((line) => { say(line, LEFT + 12, at, 10.5, { bold: true }); at -= 13; }); more.forEach((line) => { say(line, LEFT + 12, at + 1, 8.5, { color: SLATE }); at -= 11; });
    const middle = y - height / 2 - 3;
    say(rupiah(item.unit_price), UNIT, middle, 10, { end: true }); say(Number(item.quantity).toLocaleString('id-ID'), COUNT, middle + 4, 10, { middle: true }); say(item.unit, COUNT, middle - 6, 7.5, { color: SLATE, middle: true }); say(rupiah(item.total), RIGHT - 12, middle, 10, { bold: true, end: true });
    y -= height;
  });

  // The sum on the right, the payment on the left.
  const sums: Array<[string, number]> = [['Subtotal', Number(sheet.total) + Number(sheet.discount) - Number(sheet.tax ?? 0)], ...(sheet.discount > 0 ? [[project ? 'Potongan' : 'Potongan kode unik', -sheet.discount] as [string, number]] : []), ['Pajak', Number(sheet.tax ?? 0)]];
  const after: Array<[string, number]> = [...(sheet.credited > 0 ? [['Nota kredit', -sheet.credited] as [string, number]] : []), ...(sheet.paid > 0 ? [[project ? (left > 0 ? 'Uang muka' : 'Sudah dibayar') : 'Sudah dibayar', -sheet.paid] as [string, number]] : []), ...(sheet.paid + sheet.credited > 0 ? [[receipt && left > 0 ? 'Sisa saat project jadi' : 'Sisa', Math.max(0, left)] as [string, number]] : [])];
  const code = open ? sheet.qris : null, sumHeight = 18 + sums.length * 18 + 40 + after.length * 17 + (code ? 94 : 0), payHeight = open ? 150 : 90;
  y -= 22; room(Math.max(sumHeight, payHeight)); box(LEFT, y, RIGHT - LEFT, 1.5, NAVY); y -= 18;
  const start = y, SUM = 330;
  box(SUM, y - sums.length * 18 - 40, RIGHT - SUM, sums.length * 18 + 40, NAVY);
  let at = y - 19;
  sums.forEach(([label, value]) => { say(label, SUM + 14, at, 10, { color: PALE }); say(rupiah(value), RIGHT - 14, at, 10, { color: WHITE, end: true }); at -= 18; });
  box(SUM + 14, at + 10, RIGHT - SUM - 28, .7, '0.35 0.4 0.49'); at -= 7;
  say(receipt ? 'Harga sepakat' : 'Total', SUM + 14, at, 13, { bold: true, color: WHITE }); say(rupiah(sheet.total), RIGHT - 14, at, 13, { bold: true, color: LIME, end: true }); at -= 32;
  after.forEach(([label, value]) => { const last = label.startsWith('Sisa'); say(label, SUM + 14, at, 10, { bold: last }); say(rupiah(value), RIGHT - 14, at, 10, { bold: last, end: true }); at -= 17; });
  say(sheet.payments.length > 0 ? 'Pembayaran' : 'Cara pembayaran', LEFT, y - 14, 12, { bold: true }); y -= 32;
  const note = (text: string, bold = false) => fold(text, 262, 9, bold).forEach((line) => { say(line, LEFT, y, 9, { bold, color: bold ? NAVY : SLATE }); y -= 13; });
  for (const payment of sheet.payments.slice(0, 6)) { note(`${PAY_WAY_NAME[payment.way] ?? payment.way}, ${rupiah(payment.amount)}`, true); note(`Diterima ${day(payment.paid_at)}`); y -= 3; }
  if (receipt && project?.link) { const text = 'Pantau pengerjaannya', width = wide(text, 10, true) + 28; y -= 6; box(LEFT, y - 12, width, 22, LIME); say(text, LEFT + 14, y - 5, 10, { bold: true }); links.push({ page: pages.length, rect: `${LEFT} ${(y - 12).toFixed(2)} ${(LEFT + width).toFixed(2)} ${(y + 10).toFixed(2)}`, to: project.link }); y -= 24; }
  if (open) {
    if (sheet.link) { const text = 'Bayar di halaman invoice ini', width = wide(text, 10, true) + 28; box(LEFT, y - 12, width, 22, LIME); say(text, LEFT + 14, y - 5, 10, { bold: true }); links.push({ page: pages.length, rect: `${LEFT} ${(y - 12).toFixed(2)} ${(LEFT + width).toFixed(2)} ${(y + 10).toFixed(2)}`, to: sheet.link }); y -= 28; note('Atau kirim langsung ke:', true); }
    if (sheet.bank) note(`${sheet.bank.bank_name} ${sheet.bank.account_number} a.n. ${sheet.bank.account_holder_name}`);
    for (const wallet of sheet.wallets) note(`${wallet.name} ${wallet.number} a.n. ${wallet.holder_name}`);
  } else if (sheet.payments.length === 0) note(sheet.status === 'DRAFT' ? 'Ditulis setelah invoice diterbitkan.' : 'Tidak ada yang perlu dibayar.');
  if (code) {
    const unit = 84 / code.size, bottom = at - 74;
    out += `q ${unit.toFixed(4)} 0 0 ${(-unit).toFixed(4)} ${SUM + 8} ${(bottom + 84).toFixed(2)} cm 0 0 0 rg ${[...code.path.matchAll(/M(\d+) (\d+)/g)].map((square) => `${square[1]} ${square[2]} 1.02 1.02 re`).join(' ')} f Q\n`;
    say('Pindai QRIS', SUM + 100, bottom + 52, 10, { bold: true }); fold(`a.n. ${code.name}`, 112, 9).slice(0, 3).forEach((line, index) => say(line, SUM + 100, bottom + 38 - index * 12, 9, { color: SLATE })); at = bottom - 4;
  }
  y = Math.min(y, at + 8, start - 60) - 16;

  if (sheet.notes) { room(40); say('Catatan', LEFT, y, 10, { bold: true }); y -= 14; for (const line of sheet.notes.split('\n').flatMap((part) => fold(part, RIGHT - LEFT, 9))) { room(13); say(line, LEFT, y, 9, { color: SLATE }); y -= 13; } y -= 10; }

  if (receipt && project?.promises?.length) {
    room(24 + project.promises.length * 14); say('Yang kamu dapat', LEFT, y, 10, { bold: true }); y -= 15;
    for (const line of project.promises) { box(LEFT, y + 1.5, 4, 4, LIME); fold(line, RIGHT - LEFT - 14, 9).forEach((part) => { say(part, LEFT + 12, y, 9, { color: SLATE }); y -= 13; }); } y -= 10;
  }

  // Who stands behind it.
  room(52); y -= 6;
  say('Hormat kami,', LEFT, y, 9.5, { color: SLATE }); draw(LEFT, y - 12, 0.085, NAVY, false);
  say(sheet.signer, LEFT + 40, y - 30, 12, { bold: true }); say(`Pemilik ${business.name}`, LEFT + 40, y - 43, 9, { color: SLATE });
  say('Terima kasih', RIGHT, y - 28, 17, { bold: true, end: true }); say(`Ketentuan: ${sheet.site}/harga`, RIGHT, y - 43, 9, { color: SLATE, end: true });
  pages.push(out);

  const feet = pages.map((content, index) => `${content}${LINE} rg ${LEFT} 48 ${RIGHT - LEFT} .6 re f\n${(out = '', say([sheet.number && `${receipt ? 'Tanda terima' : 'Invoice'} ${sheet.number}`, `Dibuat otomatis oleh ${business.name}`].filter(Boolean).join('. '), LEFT, 34, 8, { color: SLATE }), pages.length > 1 && say(`Halaman ${index + 1} dari ${pages.length}`, RIGHT, 34, 8, { color: SLATE, end: true }), out)}`);
  const parts = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${feet.map((_, index) => `${5 + index * 2} 0 R`).join(' ')}] /Count ${feet.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    ...feet.flatMap((content, index) => [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${6 + index * 2} 0 R /Annots [${links.filter((link) => link.page === index).map((link) => `<< /Type /Annot /Subtype /Link /Rect [${link.rect}] /Border [0 0 0] /A << /S /URI /URI (${quoted(link.to)}) >> >>`).join(' ')}] >>`, `<< /Length ${content.length} >>\nstream\n${content}endstream`]),
    `<< /Title (${quoted(plain(`${receipt ? 'Tanda terima' : 'Invoice'} ${sheet.number ?? 'draft'}`))}) /Author (${quoted(plain(business.name))}) >>`];
  let file = '%PDF-1.4\n';
  const places = parts.map((part, index) => { const position = file.length; file += `${index + 1} 0 obj\n${part}\nendobj\n`; return position; });
  const table = file.length;
  file += `xref\n0 ${parts.length + 1}\n0000000000 65535 f \n${places.map((position) => `${String(position).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${parts.length + 1} /Root 1 0 R /Info ${parts.length} 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  // Everything above is plain ASCII, so one letter is one byte.
  return new TextEncoder().encode(file) as Uint8Array<ArrayBuffer>;
}
