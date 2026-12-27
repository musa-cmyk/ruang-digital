/**
 * @file packages/business/src/owner-digest.ts
 * @description What the owner reads in Telegram: the morning summary and answers to simple questions. Everything comes from get_owner_digest().
 */

export interface OwnerDigest {
  today: string;
  messages: Array<{ name: string; company: string | null; days: number }>;
  invoices: Array<{ number: string; client: string; due: string; balance: number }>;
  drafts: number;
  briefs: Array<{ number: number; title: string; status: 'NEW' | 'DISCUSS' | 'READY' }>;
  projects: Array<{ name: string; status: string; deadline: string | null }>;
  tasks: Array<{ title: string; due: string }>;
  records: Array<{ kind: 'INCIDENT' | 'MAINTENANCE' | 'CONTRACT' | 'REQUEST' | 'PRODUCT'; title: string; date: string | null }>;
  reviews: number;
  visitors: number;
  received: number;
}

const rupiah = (value: number) => `Rp${Math.round(Number(value)).toLocaleString('id-ID')}`;
const date = (value: string, long = false) => new Intl.DateTimeFormat('id-ID', { ...(long ? { weekday: 'long' as const } : {}), day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
const daysTo = (today: string, day: string) => Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
const when = (today: string, day: string) => { const left = daysTo(today, day); return left === 0 ? 'hari ini' : left === 1 ? 'besok' : left > 0 ? `${left} hari lagi` : `lewat ${-left} hari`; };
const list = (title: string, rows: string[], more = 6) => (rows.length ? [`${title}\n${rows.slice(0, more).map((row) => `- ${row}`).join('\n')}${rows.length > more ? `\n- dan ${rows.length - more} lagi` : ''}`] : []);

const RECORD = { INCIDENT: 'Gangguan', MAINTENANCE: 'Perawatan', CONTRACT: 'Kontrak berakhir', REQUEST: 'Permintaan klien', PRODUCT: 'Domain berakhir' };
const BRIEF = { NEW: 'baru', DISCUSS: 'sedang dibahas', READY: 'siap ditawarkan' };
const PROJECT: Record<string, string> = { PLANNED: 'direncanakan', IN_PROGRESS: 'dikerjakan', WAITING_CLIENT: 'menunggu klien', BLOCKED: 'macet', REVIEW: 'dicek klien', REVISION: 'revisi', READY_TO_DEPLOY: 'siap tayang', DEPLOYED: 'sudah tayang', HANDOVER: 'serah terima', ON_HOLD: 'ditunda' };

const messages = (d: OwnerDigest) => list(`Pesan belum dibaca (${d.messages.length})`, d.messages.map((m) => `${m.name}${m.company ? `, ${m.company}` : ''} (${m.days <= 0 ? 'hari ini' : `${m.days} hari lalu`})`));
const bill = (d: OwnerDigest) => (i: OwnerDigest['invoices'][number]) => `${i.client}, ${rupiah(i.balance)}, jatuh tempo ${when(d.today, i.due)} (${i.number})`;
const tasks = (d: OwnerDigest) => list('Tugas', d.tasks.map((t) => `${t.title} (${when(d.today, t.due)})`));
const records = (d: OwnerDigest) => list('Operasional', d.records.map((r) => `${RECORD[r.kind]}: ${r.title}${r.kind === 'INCIDENT' || !r.date ? '' : ` (${when(d.today, r.date)})`}`));
const briefs = (d: OwnerDigest) => list('Rancangan', d.briefs.map((b) => `R-${b.number} ${b.title} (${BRIEF[b.status]})`));

/** The daily summary. Bills show only when due within three days, so the message stays short. */
export function morningText(d: OwnerDigest): string {
  const near = d.projects.filter((p) => p.status === 'BLOCKED' || (p.deadline && p.status !== 'ON_HOLD' && daysTo(d.today, p.deadline) <= 3));
  const parts = [
    ...messages(d),
    ...list('Tagihan', d.invoices.filter((i) => daysTo(d.today, i.due) <= 3).map(bill(d))),
    ...tasks(d),
    ...list('Proyek', near.map((p) => `${p.name} (${p.status === 'BLOCKED' ? 'macet' : `tenggat ${when(d.today, p.deadline!)}`})`)),
    ...records(d), ...briefs(d),
    ...(d.drafts || d.reviews ? [[d.drafts && `${d.drafts} penawaran masih draft`, d.reviews && `${d.reviews} ulasan menunggu diperiksa`].filter(Boolean).join('. ') + '.'] : []),
  ];
  return [`Ruang Digital, ${date(d.today, true)}`, ...(parts.length ? parts : ['Tidak ada yang menunggu hari ini.']), `Pengunjung situs kemarin: ${d.visitors}`].join('\n\n');
}

export const OWNER_QUESTIONS = ['/ringkasan', '/belumbayar', '/pesan', '/proyek', '/rancangan', '/uang', '/perawatan'] as const;

/** Answers a command or a plain question. `null` when the question is about something else. */
export function answerOwner(question: string, d: OwnerDigest): string | null {
  const text = question.toLowerCase();
  const has = (pattern: RegExp) => pattern.test(text);
  const or = (rows: string[], empty: string) => rows.join('\n\n') || empty;
  if (has(/ringkas|rangkum|hari ini|kabar|menunggu/)) return morningText(d);
  if (has(/bayar|tagih|invoice|utang|hutang|lunas|tempo/)) return or(list(`Belum dibayar, total ${rupiah(d.invoices.reduce((sum, i) => sum + Number(i.balance), 0))}`, d.invoices.map(bill(d)), 15), 'Tidak ada tagihan yang belum dibayar.');
  if (has(/uang|pemasukan|pendapatan|penghasilan|omzet/)) return `Uang masuk dari invoice bulan ini: ${rupiah(d.received)}. Belum dibayar: ${rupiah(d.invoices.reduce((sum, i) => sum + Number(i.balance), 0))}.`;
  if (has(/rancangan/)) return or(briefs(d), 'Tidak ada rancangan yang sedang berjalan.');
  if (has(/pesan|permintaan baru|klien baru|form/)) return or(messages(d), 'Semua pesan sudah dibaca.');
  if (has(/perawatan|gangguan|kontrak|domain|operasional|permintaan/)) return or(records(d), 'Tidak ada gangguan, dan tidak ada perawatan, kontrak, atau domain yang mendekati tanggalnya.');
  if (has(/tugas/)) return or(tasks(d), 'Tidak ada tugas yang jatuh tempo.');
  if (has(/proyek|kerja/)) return or(list(`Proyek berjalan (${d.projects.length})`, d.projects.map((p) => `${p.name}, ${PROJECT[p.status] ?? p.status}${p.deadline ? `, tenggat ${when(d.today, p.deadline)}` : ''}`), 15), 'Tidak ada proyek yang sedang berjalan.');
  if (has(/pengunjung|kunjung/)) return `Pengunjung situs kemarin: ${d.visitors}.`;
  if (has(/ulasan|testimoni/)) return d.reviews ? `${d.reviews} ulasan menunggu kamu periksa.` : 'Tidak ada ulasan yang menunggu.';
  if (has(/draft|penawaran/)) return d.drafts ? `${d.drafts} penawaran masih draft.` : 'Tidak ada penawaran yang masih draft.';
  return null;
}
