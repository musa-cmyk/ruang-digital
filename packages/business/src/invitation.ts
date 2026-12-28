/**
 * @file packages/business/src/invitation.ts
 * @description Digital invitations: the levels, the designs, and what a maker may write. Used by the form, the server and the control app.
 */

export type InvitationPlan = 'FREE' | 'BASIC' | 'PREMIUM' | 'LUXURY';
/** `open` levels can be made now; the others are announced only. */
export const INVITATION_PLANS: Array<{ id: InvitationPlan | 'CUSTOM'; name: string; price: number; from?: boolean; life: string; days: number; open: boolean; gets: string[] }> = [
  { id: 'FREE', name: 'Gratis', price: 0, life: '30 hari', days: 30, open: true, gets: ['Satu model tiap acara', 'Isi sendiri', 'Ada tanda Ruang Digital'] },
  { id: 'BASIC', name: 'Basic', price: 20_000, life: '3 bulan', days: 90, open: true, gets: ['Pilih model', 'Nama tamu di undangan', 'Hitung mundur', 'Tanpa tanda'] },
  { id: 'PREMIUM', name: 'Premium', price: 50_000, life: '6 bulan', days: 180, open: false, gets: ['Galeri foto dan musik', 'Konfirmasi hadir', 'Ucapan tamu', 'Amplop digital'] },
  { id: 'LUXURY', name: 'Luxury', price: 99_000, life: '1 tahun', days: 365, open: false, gets: ['Pembuka bergerak', 'Cerita kalian', 'Kami yang mengisi'] },
  { id: 'CUSTOM', name: 'Custom', price: 250_000, from: true, life: '1 tahun', days: 365, open: false, gets: ['Desain baru khusus acaramu'] },
];
export const planOf = (id: string | null | undefined) => INVITATION_PLANS.find((plan) => plan.id === id);


export const INVITATION_MODELS = [
  { id: 'lengkung', name: 'Lengkung', kind: 'NIKAH', free: true },
  { id: 'kawung', name: 'Kawung', kind: 'NIKAH', free: false },
  { id: 'ladang', name: 'Ladang', kind: 'NIKAH', free: false },
  { id: 'mawar', name: 'Mawar', kind: 'NIKAH', free: false },
] as const;
export type InvitationModel = (typeof INVITATION_MODELS)[number]['id'];
export const isInvitationModel = (id: unknown): id is InvitationModel => INVITATION_MODELS.some((model) => model.id === id);
/** A design that is not paid for falls back to the free one. */
export const shownModel = (model: string, plan: string | null): InvitationModel => (isInvitationModel(model) && (plan !== 'FREE' || INVITATION_MODELS.find((item) => item.id === model)!.free) ? model : 'lengkung');

export const ZONES = { WIB: '+07:00', WITA: '+08:00', WIT: '+09:00' } as const;
export type InvitationZone = keyof typeof ZONES;
export interface InvitationEvent { name: string; date: string; start: string; end: string; place: string; address: string; map: string }
export interface InvitationData { nick1: string; nick2: string; full1: string; full2: string; parents1: string; parents2: string; opening: string; closing: string; zone: InvitationZone; events: InvitationEvent[] }

export const OPENINGS = {
  islami: 'Assalamu’alaikum warahmatullahi wabarakatuh. Dengan memohon rahmat dan rida Allah, kami mengundang Bapak, Ibu, dan Saudara untuk hadir di pernikahan kami.',
  umum: 'Dengan penuh syukur, kami mengundang Bapak, Ibu, dan Saudara untuk hadir di hari pernikahan kami.',
} as const;
export const CLOSING = 'Kehadiran dan doa Bapak, Ibu, dan Saudara adalah kebahagiaan bagi kami.';

export const emptyEvent = (name = 'Akad nikah'): InvitationEvent => ({ name, date: '', start: '', end: '', place: '', address: '', map: '' });
export const emptyInvitation = (): InvitationData => ({ nick1: '', nick2: '', full1: '', full2: '', parents1: '', parents2: '', opening: OPENINGS.islami, closing: CLOSING, zone: 'WIB', events: [emptyEvent()] });
export const SAMPLE_INVITATION: InvitationData = {
  nick1: 'Ayu', nick2: 'Bima', full1: 'Ayu Larasati', full2: 'Bima Prakoso', parents1: 'Putri Bapak Contoh dan Ibu Contoh', parents2: 'Putra Bapak Misal dan Ibu Misal', opening: OPENINGS.umum, closing: CLOSING, zone: 'WIB',
  events: [{ name: 'Akad nikah', date: '2027-06-12', start: '08:00', end: '10:00', place: 'Masjid Contoh', address: 'Jl. Contoh No. 1, Kota Contoh', map: '' }, { name: 'Resepsi', date: '2027-06-12', start: '11:00', end: '', place: 'Gedung Contoh', address: 'Jl. Contoh No. 2, Kota Contoh', map: '' }],
};

export const INVITATION_LIMITS = { nick: 24, full: 60, parents: 90, opening: 400, closing: 300, event: 30, place: 70, address: 160, map: 500, events: 3 } as const;
const MAP_HOSTS = ['maps.app.goo.gl', 'goo.gl', 'maps.google.com', 'www.google.com', 'google.com', 'www.google.co.id', 'google.co.id'];
/** Only Google Maps, so an invitation can never send a guest somewhere else. */
export function safeMap(value: string): string | null {
  if (!value) return '';
  try {
    const url = new URL(value);
    const maps = url.hostname.startsWith('maps.') || url.pathname.startsWith('/maps');
    return url.protocol === 'https:' && MAP_HOSTS.includes(url.hostname) && maps && !url.username && !url.port ? url.toString() : null;
  } catch { return null; }
}
export const mapLink = (event: InvitationEvent) => event.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([event.place, event.address].filter(Boolean).join(', '))}`;

const LINK = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|id|xyz|site|top|link|click|me|io|co|ly|shop|online|app|dev)\b/i;
export type InvitationProblem = { field: string; message: string };

/** Reads what the form sent. The first problem names its field, so the form can jump to it. */
export function readInvitation(input: unknown): { valid: true; value: InvitationData } | { valid: false } & InvitationProblem {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const text = (value: unknown, limit: number, lines = false) => (typeof value === 'string' ? value.normalize('NFC').replace(lines ? /[^\S\n]+/g : /\s+/g, ' ').replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').trim().slice(0, limit) : '');
  const L = INVITATION_LIMITS;
  const value: InvitationData = {
    nick1: text(source.nick1, L.nick), nick2: text(source.nick2, L.nick), full1: text(source.full1, L.full), full2: text(source.full2, L.full),
    parents1: text(source.parents1, L.parents), parents2: text(source.parents2, L.parents), opening: text(source.opening, L.opening, true), closing: text(source.closing, L.closing, true), zone: source.zone === 'WITA' || source.zone === 'WIT' ? source.zone : 'WIB', events: [],
  };
  const fail = (field: string, message: string) => ({ valid: false as const, field, message });
  if (!value.nick1) return fail('nick1', 'Isi nama panggilan mempelai wanita.');
  if (!value.nick2) return fail('nick2', 'Isi nama panggilan mempelai pria.');
  const events = Array.isArray(source.events) ? source.events.slice(0, L.events) : [];
  if (!events.length) return fail('events', 'Isi paling sedikit satu acara.');
  for (const [index, raw] of events.entries()) {
    const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const at = (key: string) => `events.${index}.${key}`;
    const event = { name: text(row.name, L.event) || 'Acara', date: text(row.date, 10), start: text(row.start, 5), end: text(row.end, 5), place: text(row.place, L.place), address: text(row.address, L.address), map: '' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date) || Number.isNaN(Date.parse(event.date)) || new Date(`${event.date}T00:00:00Z`).toISOString().slice(0, 10) !== event.date) return fail(at('date'), `Isi tanggal ${event.name.toLowerCase()}.`);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(event.start)) return fail(at('start'), `Isi jam mulai ${event.name.toLowerCase()}.`);
    if (event.end && !/^([01]\d|2[0-3]):[0-5]\d$/.test(event.end)) return fail(at('end'), 'Jam selesainya belum benar.');
    if (!event.place) return fail(at('place'), `Isi tempat ${event.name.toLowerCase()}.`);
    const map = safeMap(typeof row.map === 'string' ? row.map.trim().slice(0, L.map) : '');
    if (map === null) return fail(at('map'), 'Tautannya harus dari Google Maps. Boleh dikosongkan.');
    value.events.push({ ...event, map });
  }
  const written: Array<[string, string]> = [...(['nick1', 'nick2', 'full1', 'full2', 'parents1', 'parents2', 'opening', 'closing'] as const).map((key): [string, string] => [key, value[key]]), ...value.events.flatMap((event, index) => (['name', 'place', 'address'] as const).map((key): [string, string] => [`events.${index}.${key}`, event[key]]))];
  const linked = written.find(([, words]) => LINK.test(words));
  if (linked) return fail(linked[0], 'Alamat website tidak bisa dimasukkan ke bagian ini.');
  return { valid: true, value };
}

export const invitationSlug = (data: Pick<InvitationData, 'nick1' | 'nick2'>) => [data.nick1, data.nick2].map((name) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 18).replace(/-+$/, '')).filter(Boolean).join('-') || 'undangan';
export const longDate = (date: string) => (date ? new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)) : '');
export const hours = (event: Pick<InvitationEvent, 'start' | 'end'>, zone: InvitationZone) => (event.start ? (event.end ? `${event.start.replace(':', '.')} sampai ${event.end.replace(':', '.')} ${zone}` : `${event.start.replace(':', '.')} ${zone} sampai selesai`) : '');
/** The first event, whichever order they were written in. */
export const firstEvent = (data: Pick<InvitationData, 'events'>) => [...data.events].filter((event) => event.date).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))[0];
export const startsAt = (event: InvitationEvent, zone: InvitationZone) => Date.parse(`${event.date}T${event.start || '00:00'}:00${ZONES[zone]}`);
/** The guest's name travels after the # sign, so it never reaches a server. */
export const guestLink = (address: string, guest: string) => `${address}#${encodeURIComponent(guest.trim().replace(/\s+/g, ' ').slice(0, 60))}`;
export const guestFrom = (hash: string) => { try { return decodeURIComponent(hash.replace(/^#/, '')).replace(/\s+/g, ' ').trim().slice(0, 60); } catch { return ''; } };
