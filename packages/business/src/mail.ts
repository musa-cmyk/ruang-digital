/**
 * @file packages/business/src/mail.ts
 * @description The emails a client gets, as a subject, a page and plain words. Tables and inline styles only, because Gmail and Outlook drop the rest.
 */

export interface Mail { subject: string; html: string; text: string }
interface Parts { subject: string; hello: string; title: string; words: string[]; rows: Array<[string, string]>; strong?: string; button: { label: string; link: string }; file?: string; after?: string }
export interface MailFrom { name: string; site: string; whatsapp: string }

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NAVY = '#0b1220', LIME = '#a8f843', SLATE = '#4a5568', FONT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

export function writeMail(from: MailFrom, part: Parts): Mail {
  const row = ([label, value]: [string, string]) => { const last = label === part.strong; return `<tr><td style="${FONT}padding:9px 12px 9px 0;border-top:1px solid #e5e7eb;font-size:15px;color:${SLATE}">${safe(label)}</td><td align="right" style="${FONT}padding:9px 0;border-top:1px solid #e5e7eb;font-size:${last ? 18 : 15}px;font-weight:${last ? 700 : 600};color:${NAVY}">${safe(value)}</td></tr>`; };
  const say = (text: string, style = '') => `<p style="${FONT}margin:0 0 14px;font-size:16px;line-height:1.55;color:${NAVY};${style}">${safe(text)}</p>`;
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${safe(part.subject)}</title></head><body style="margin:0;background:#eef0f4"><div style="display:none;max-height:0;overflow:hidden">${safe(part.words[0] ?? '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f4"><tr><td align="center" style="padding:20px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">
<tr><td style="background:${NAVY};border-bottom:6px solid ${LIME};padding:20px 28px;${FONT}font-size:20px;font-weight:800;color:#ffffff">${safe(from.name)}<span style="color:${LIME}">.</span></td></tr>
<tr><td style="padding:30px 28px 8px"><h1 style="${FONT}margin:0 0 16px;font-size:25px;line-height:1.2;color:${NAVY}">${safe(part.title)}</h1>${say(part.hello)}${part.words.map((line) => say(line)).join('')}</td></tr>
<tr><td style="padding:4px 28px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:1px solid #e5e7eb">${part.rows.map(row).join('')}</table></td></tr>
<tr><td style="padding:0 28px 26px"><a href="${safe(part.button.link)}" style="${FONT}display:inline-block;background:${LIME};color:${NAVY};font-size:16px;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:999px">${safe(part.button.label)}</a>${part.file ? `<p style="${FONT}margin:16px 0 0;font-size:14px;color:${SLATE}">Terlampir: ${safe(part.file)}</p>` : ''}</td></tr>
${part.after ? `<tr><td style="padding:0 28px 26px">${say(part.after, `margin:0;font-size:15px;color:${SLATE};`)}</td></tr>` : ''}
<tr><td style="background:#f4f5f8;padding:20px 28px;${FONT}font-size:14px;line-height:1.6;color:${SLATE}">Ada yang mau ditanyakan? Balas email ini atau <a href="${safe(from.whatsapp)}" style="color:${NAVY};font-weight:600">chat WhatsApp</a>.<br>Musa Abdullah, ${safe(from.name)}<br><a href="https://${safe(from.site)}" style="color:${SLATE}">${safe(from.site)}</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [part.hello, '', ...part.words, '', ...part.rows.map(([label, value]) => `${label}: ${value}`), '', `${part.button.label}: ${part.button.link}`, ...(part.file ? [`Terlampir: ${part.file}`] : []), ...(part.after ? ['', part.after] : []), '', 'Ada yang mau ditanyakan? Balas email ini.', `Musa Abdullah, ${from.name}`, `https://${from.site}`].join('\n');
  return { subject: part.subject, html, text };
}

export const orderMail = (from: MailFrom, order: { client: string; about: string; number: string; date: string; link: string }) => writeMail(from, {
  subject: `Pesananmu sudah kami terima (${order.number})`, title: 'Pesananmu sudah kami terima', hello: `Halo ${order.client},`,
  words: ['Terima kasih, formulirmu sudah masuk. Kami baca dulu, lalu menghubungimu lewat WhatsApp untuk membahas isi dan harganya.', 'Belum ada yang perlu dibayar.'],
  rows: [['Pesanan', order.about], ['Nomor', order.number], ['Masuk', order.date]], button: { label: 'Pantau pesanan', link: order.link },
});
/** `left` is null when everything was paid at the start. */
export const receiptMail = (from: MailFrom, job: { client: string; name: string; number: string; price: string; paid: string; left: string | null; deadline: string; link: string }) => writeMail(from, {
  subject: `Tanda terima ${job.number}: ${job.name}`, title: 'Project-mu mulai dikerjakan', hello: `Halo ${job.client},`,
  words: [`${job.left ? 'Uang muka' : 'Pembayaran'} ${job.paid} sudah kami terima, terima kasih. Tanda terimanya kami lampirkan untuk kamu simpan.`],
  rows: [['Project', job.name], ['Harga sepakat', job.price], ...(job.left ? [['Uang muka', job.paid], ['Sisa saat project jadi', job.left]] as Array<[string, string]> : []), ['Perkiraan selesai', job.deadline]], strong: job.left ? 'Sisa saat project jadi' : 'Harga sepakat',
  button: { label: 'Pantau pengerjaannya', link: job.link }, file: `Tanda Terima ${job.number}.pdf`,
});
export const billMail = (from: MailFrom, job: { client: string; name: string; invoice: string; price: string; paid: string; left: string; due: string; link: string }) => writeMail(from, {
  subject: `Project-mu sudah jadi: ${job.name}`, title: 'Project-mu sudah jadi', hello: `Halo ${job.client},`,
  words: ['Hasilnya sudah siap. Setelah sisa pembayarannya kami terima, semuanya kami serahkan kepadamu.'],
  rows: [['Project', job.name], ['Harga sepakat', job.price], ['Uang muka', `-${job.paid}`], ['Sisa yang dibayar', job.left], ['Jatuh tempo', job.due]], strong: 'Sisa yang dibayar',
  button: { label: 'Lihat dan bayar', link: job.link }, file: `Invoice ${job.invoice}.pdf`,
});
export const paidMail = (from: MailFrom, job: { client: string; name: string; invoice: string; price: string; link: string }) => writeMail(from, {
  subject: `Lunas dan siap dipakai: ${job.name}`, title: 'Lunas, terima kasih', hello: `Halo ${job.client},`,
  words: [`Pembayaranmu sudah lengkap, dan ${job.name} sekarang milikmu.`],
  rows: [['Project', job.name], ['Total dibayar', job.price], ['Garansi perbaikan', '30 hari setelah serah terima']], strong: 'Total dibayar',
  button: { label: 'Buka halaman project', link: job.link }, file: `Invoice ${job.invoice}.pdf`, after: 'Kalau ada nama pengguna dan kata sandi, kami kirim terpisah lewat WhatsApp, tidak lewat email.',
});
export const purchaseMail = (from: MailFrom, buy: { client: string; items: string; invoice: string; total: string; way: string; link: string }) => writeMail(from, {
  subject: `Berkasmu siap diunduh (${buy.invoice})`, title: 'Berkasmu siap diunduh', hello: `Halo ${buy.client},`,
  words: ['Pembayaranmu sudah kami terima. Berkasnya bisa langsung kamu unduh.'],
  rows: [['Yang dibeli', buy.items], ['Dibayar lewat', buy.way], ['Total', buy.total]], strong: 'Total',
  button: { label: 'Unduh berkas', link: buy.link }, file: `Invoice ${buy.invoice}.pdf`, after: 'Simpan email ini. Tautannya khusus untukmu, jadi jangan dibagikan.',
});
export const demoMail = (from: MailFrom, demo: { business: string; model: string; custom: boolean; until: string; link: string }) => writeMail(from, {
  subject: `Demo website ${demo.business} sudah jadi`, title: 'Demomu sudah jadi', hello: `Halo ${demo.business},`,
  words: [demo.custom ? 'Demo yang kamu minta sudah selesai kami buatkan. Buka di HP atau komputer, dan tunjukkan ke siapa saja yang perlu melihatnya.' : 'Ini tautan demo websitemu. Buka di HP atau komputer, dan tunjukkan ke siapa saja yang perlu melihatnya.'],
  rows: [['Model', demo.model], ['Tautan aktif sampai', demo.until]], button: { label: 'Buka demoku', link: demo.link },
  after: 'Demonya gratis dan tidak mewajibkan apa-apa. Kalau cocok, tekan "Aku cocok" di halaman demonya.',
});
export const testMail = (from: MailFrom) => writeMail(from, {
  subject: 'Email Ruang Digital sudah menyala', title: 'Emailnya sudah menyala', hello: 'Halo Musa,',
  words: ['Ini contoh dari ruang kontrol. Mulai sekarang klien mendapat email seperti ini secara otomatis.'],
  rows: [['Pesanan masuk', 'Tanda sudah diterima'], ['Uang muka masuk', 'Tanda terima project'], ['Project jadi', 'Invoice pelunasan'], ['Lunas', 'Ucapan terima kasih'], ['Beli template', 'Invoice dan unduhan']],
  button: { label: 'Buka situs', link: `https://${from.site}` },
});
/** Marks a try-out so nobody pays it. */
export const practiceMail = (mail: Mail): Mail => ({ ...mail, subject: `[Uji coba] ${mail.subject}` });

export type MailProblem = 'LOGIN' | 'ADDRESS' | 'LIMIT' | 'CONNECTION' | 'CONTENT';
export const MAIL_PROBLEM: Record<MailProblem, string> = {
  LOGIN: 'Gmail menolak sandi aplikasinya. Buat yang baru, lalu simpan di Pengaturan.', ADDRESS: 'Alamat email kliennya tidak diterima. Periksa tulisannya.', LIMIT: 'Batas kirim Gmail hari ini habis. Coba lagi besok.',
  CONNECTION: 'Gmail tidak menjawab. Coba kirim lagi.', CONTENT: 'Isi emailnya gagal disusun. Kabari Claude.',
};
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
/** A tidy address, or null when it cannot be one. */
export const readEmail = (value: unknown): string | null => { const text = typeof value === 'string' ? value.trim().toLowerCase() : ''; return text.length <= 200 && EMAIL.test(text) ? text : null; };
