/**
 * @file packages/business/src/invitation.ts
 * @description Digital invitations: the levels, the designs, and what a maker may write. Used by the form, the server and the control app.
 */

export type InvitationPlan = 'FREE' | 'BASIC' | 'PREMIUM' | 'LUXURY';
/** `open` levels can be made now; the others are announced only. */
export const INVITATION_PLANS: Array<{ id: InvitationPlan | 'CUSTOM'; name: string; price: number; from?: boolean; life: string; days: number; open: boolean; gets: string[] }> = [
  { id: 'FREE', name: 'Gratis', price: 0, life: '30 hari', days: 30, open: true, gets: ['Tiga model: foto, ilustrasi, nama saja', 'Animasi ringan', 'Peta dan simpan ke kalender', 'Konfirmasi lewat WhatsApp', 'Ada tanda Ruang Digital'] },
  { id: 'BASIC', name: 'Basic', price: 20_000, life: '3 bulan', days: 90, open: true, gets: ['Semua model', 'Pembuka dan animasi khas tiap model', 'Sampai 4 foto', 'Nama tamu di undangan', 'Hitung mundur', 'Tanpa tanda'] },
  { id: 'PREMIUM', name: 'Premium', price: 50_000, life: '6 bulan', days: 180, open: false, gets: ['Kami yang mengisi, satu kali revisi', 'Animasi berlapis dan musik', 'Galeri foto', 'Daftar hadir dan ucapan tamu', 'Amplop digital'] },
  { id: 'LUXURY', name: 'Luxury', price: 99_000, life: '1 tahun', days: 365, open: false, gets: ['Pembuka seperti film pendek', 'Cerita kalian yang bergerak', 'Dua kali revisi'] },
  { id: 'CUSTOM', name: 'Custom', price: 250_000, from: true, life: '1 tahun', days: 365, open: false, gets: ['Desain dan animasi baru khusus acaramu'] },
];
/** What sets the levels apart, in the order they are added. One value per level: a word, yes, or no. */
export const PLAN_FEATURES: Array<{ name: string; values: [string | boolean, string | boolean, string | boolean, string | boolean, string | boolean]; says: (value: string) => string }> = [
  { name: 'Animasi', values: ['ringan', 'khas', 'berlapis', 'seperti film', 'khusus'], says: (value) => `Animasi ${({ khas: 'khas tiap model', 'seperti film': 'seperti film pendek', khusus: 'dibuat khusus' } as Record<string, string>)[value] ?? value}` },
  { name: 'Model', values: ['3', 'semua', 'semua', 'semua', 'milikmu'], says: (value) => (value === '3' ? '3 model' : value === 'semua' ? 'Semua model' : 'Model milikmu sendiri') },
  { name: 'Foto', values: ['2', '4', 'galeri', 'galeri', 'galeri'], says: (value) => (value === 'galeri' ? 'Galeri foto' : `${value} foto`) },
  { name: 'Peta, kalender, konfirmasi WhatsApp', values: [true, true, true, true, true], says: String },
  { name: 'Nama tiap tamu', values: [false, true, true, true, true], says: String },
  { name: 'Hitung mundur', values: [false, true, true, true, true], says: String },
  { name: 'Tanpa tanda Ruang Digital', values: [false, true, true, true, true], says: String },
  { name: 'Musik', values: [false, false, true, true, true], says: String },
  { name: 'Daftar hadir dan ucapan', values: [false, false, true, true, true], says: String },
  { name: 'Amplop digital', values: [false, false, true, true, true], says: String },
  { name: 'Cerita kalian', values: [false, false, false, true, true], says: String },
  { name: 'Kami yang mengisi', values: [false, false, true, true, true], says: String },
  { name: 'Revisi', values: [false, false, '1 kali', '2 kali', '2 kali'], says: (value) => `Revisi ${value}` },
  { name: 'Desain baru dari nol', values: [false, false, false, false, true], says: String },
];
export const planOf = (id: string | null | undefined) => INVITATION_PLANS.find((plan) => plan.id === id);


/** The kinds of occasion. `open` ones have designs that can be made now; the others are announced, with what their sample cards say. */
export type InvitationKind = 'nikah' | 'ulang-tahun' | 'aqiqah' | 'khitanan' | 'wisuda' | 'syukuran' | 'pengajian' | 'lainnya';
export const INVITATION_KINDS: Array<{ id: InvitationKind; name: string; title: string; open: boolean; line: string; sample: string }> = [
  { id: 'nikah', name: 'Pernikahan', title: 'Undangan pernikahan', open: true, line: 'Kami akan menikah', sample: 'Ayu & Bima' },
  { id: 'ulang-tahun', name: 'Ulang tahun', title: 'Undangan ulang tahun', open: true, line: 'Yuk, rayakan ulang tahun', sample: 'Dara' },
  { id: 'aqiqah', name: 'Aqiqah', title: 'Undangan aqiqah', open: true, line: 'Syukuran kelahiran', sample: 'Hanif' },
  { id: 'khitanan', name: 'Khitanan', title: 'Undangan khitanan', open: true, line: 'Tasyakuran khitanan', sample: 'Rafa' },
  { id: 'wisuda', name: 'Wisuda', title: 'Undangan wisuda', open: false, line: 'Syukuran wisuda', sample: 'Nadia' },
  { id: 'syukuran', name: 'Syukuran', title: 'Undangan syukuran', open: false, line: 'Syukuran rumah baru', sample: 'Keluarga Contoh' },
  { id: 'pengajian', name: 'Pengajian', title: 'Undangan pengajian', open: false, line: 'Mari hadir di', sample: 'Pengajian Akbar' },
  { id: 'lainnya', name: 'Acara lain', title: 'Undangan acara lain', open: false, line: 'Lamaran, tujuh bulanan, reuni', sample: 'Acaramu' },
];

/** Every level has designs with photos, with drawn figures, and with names only. */
export type InvitationStyle = 'foto' | 'kartun' | 'polos';
export const INVITATION_STYLES: Record<InvitationStyle, string> = { foto: 'Foto', kartun: 'Ilustrasi', polos: 'Nama saja' };
/** Occasions that have designs, and the word the database keeps for each. */
export type MadeKind = 'nikah' | 'ulang-tahun' | 'aqiqah' | 'khitanan';
export const KIND_CODES: Record<MadeKind, string> = { nikah: 'NIKAH', 'ulang-tahun': 'ULTAH', aqiqah: 'AQIQAH', khitanan: 'KHITAN' };
export const isMadeKind = (kind: unknown): kind is MadeKind => typeof kind === 'string' && kind in KIND_CODES;
export const INVITATION_MODELS = [
  { id: 'jendela', name: 'Jendela', style: 'foto', free: true },
  { id: 'payung', name: 'Payung', style: 'kartun', free: true },
  { id: 'benang', name: 'Benang', style: 'polos', free: true },
  { id: 'mawar', name: 'Mawar', style: 'foto', free: false },
  { id: 'ladang', name: 'Ladang', style: 'foto', free: false },
  { id: 'joglo', name: 'Joglo', style: 'kartun', free: false },
  { id: 'lampion', name: 'Lampion', style: 'kartun', free: false },
  { id: 'kawung', name: 'Kawung', style: 'polos', free: false },
  { id: 'angka', name: 'Angka', style: 'foto', free: true, kind: 'ulang-tahun' },
  { id: 'lilin', name: 'Lilin', style: 'kartun', free: true, kind: 'ulang-tahun' },
  { id: 'karcis', name: 'Karcis', style: 'polos', free: true, kind: 'ulang-tahun' },
  { id: 'selimut', name: 'Selimut', style: 'foto', free: true, kind: 'aqiqah' },
  { id: 'bulan', name: 'Bulan', style: 'kartun', free: true, kind: 'aqiqah' },
  { id: 'gantung', name: 'Gantung', style: 'polos', free: true, kind: 'aqiqah' },
  { id: 'ubin', name: 'Ubin', style: 'foto', free: true, kind: 'khitanan' },
  { id: 'arakan', name: 'Arak-arakan', style: 'kartun', free: true, kind: 'khitanan' },
  { id: 'sarung', name: 'Sarung', style: 'polos', free: true, kind: 'khitanan' },
] as const satisfies ReadonlyArray<{ id: string; name: string; style: InvitationStyle; free: boolean; kind?: MadeKind }>;
export const modelOf = (id: InvitationModel) => INVITATION_MODELS.find((model) => model.id === id)!;
export type InvitationModel = (typeof INVITATION_MODELS)[number]['id'];
export const kindOfModel = (id: InvitationModel): MadeKind => { const model = modelOf(id); return 'kind' in model ? model.kind : 'nikah'; };
export const modelsOf = (kind: MadeKind) => INVITATION_MODELS.filter((model) => kindOfModel(model.id) === kind);
export const isInvitationModel = (id: unknown): id is InvitationModel => INVITATION_MODELS.some((model) => model.id === id);
/** A design that is not paid for falls back to the free one of the same style. */
export const freeModel = (model: InvitationModel): InvitationModel => (modelOf(model).free ? model : modelsOf(kindOfModel(model)).find((item) => item.free && item.style === modelOf(model).style)!.id);
/** The first free designs were replaced on 29 December 2026; invitations made with them show the new one. */
const REPLACED: Record<string, InvitationModel> = { lengkung: 'jendela', taman: 'payung', aksara: 'benang' };
export const currentModel = (model: string): InvitationModel => (isInvitationModel(model) ? model : (REPLACED[model] ?? 'jendela'));
export const shownModel = (model: string, plan: string | null): InvitationModel => (plan === 'FREE' ? freeModel(currentModel(model)) : currentModel(model));

/** Photos of an invitation, and which of them a level may show. */
export const PHOTO_PLACES = { pair: 'Foto berdua', venue: 'Foto lokasi', one: 'Foto mempelai wanita', two: 'Foto mempelai pria' } as const;
export type PhotoPlace = keyof typeof PHOTO_PLACES;
/** The same places under the names that fit one person. */
export const photoName = (place: PhotoPlace, kind: MadeKind) => (kind === 'nikah' ? PHOTO_PLACES[place] : { pair: kind === 'ulang-tahun' ? 'Foto yang berulang tahun' : 'Foto anak', venue: 'Foto lokasi', one: 'Foto kenangan 1', two: 'Foto kenangan 2' }[place]);
export const placesFor = (plan: string | null): PhotoPlace[] => (plan === null || plan === 'FREE' ? ['pair', 'venue'] : ['pair', 'one', 'two', 'venue']);
export const PHOTO_BYTES = 230_000;
/** What the cartoon couple wears. */
export const LOOKS = { hijab: 'Berhijab', jawa: 'Adat Jawa', modern: 'Modern' } as const;
export type Look = keyof typeof LOOKS;
/** The dress a cartoon design starts with. */
export const modelLook = (model: InvitationModel): Look => (model === 'lampion' ? 'modern' : 'hijab');

export const ZONES = { WIB: '+07:00', WITA: '+08:00', WIT: '+09:00' } as const;
export type InvitationZone = keyof typeof ZONES;
export interface InvitationEvent { name: string; date: string; start: string; end: string; place: string; address: string; map: string }
export interface InvitationData { /** The age being celebrated, birthdays only. */ age: string; /** The day of birth, aqiqah only. May be empty. */ born: string; nick1: string; nick2: string; full1: string; full2: string; parents1: string; parents2: string; opening: string; closing: string; look: Look; quote: string; quoteBy: string; note: string; also: string; rsvp: string; zone: InvitationZone; events: InvitationEvent[] }

export const OPENINGS = {
  islami: 'Assalamu’alaikum warahmatullahi wabarakatuh. Dengan memohon rahmat dan rida Allah, kami mengundang Bapak, Ibu, dan Saudara untuk hadir di pernikahan kami.',
  umum: 'Dengan penuh syukur, kami mengundang Bapak, Ibu, dan Saudara untuk hadir di hari pernikahan kami.',
} as const;
export const QUOTES = {
  rum: { name: 'Makna Ar-Rum 21', text: 'Di antara tanda kebesaran-Nya, Dia menciptakan pasangan untuk kalian supaya hati kalian tenteram, lalu Dia menumbuhkan kasih dan sayang di antara kalian.', by: 'Makna QS Ar-Rum ayat 21' },
  umum: { name: 'Kalimat umum', text: 'Dua keluarga menjadi satu, dan satu doa kami: semoga rumah yang kami bangun selalu hangat.', by: '' },
} as const;
export const CLOSING = 'Kehadiran dan doa Bapak, Ibu, dan Saudara adalah kebahagiaan bagi kami.';

/** Ready words for each occasion. The first opening is the one a new form starts with. */
export const KIND_WORDS: Record<MadeKind, { openings: Array<{ name: string; text: string }>; closing: string; quotes: Array<{ name: string; text: string; by: string }>; events: string[]; /** As in "di pernikahan ..." */ noun: string }> = {
  nikah: { openings: [{ name: 'Pembuka Islami', text: OPENINGS.islami }, { name: 'Pembuka umum', text: OPENINGS.umum }], closing: CLOSING, quotes: Object.values(QUOTES), events: ['Akad nikah', 'Resepsi', 'Pemberkatan', 'Ngunduh mantu'], noun: 'pernikahan' },
  'ulang-tahun': {
    openings: [
      { name: 'Untuk anak', text: 'Halo, teman-teman! Sebentar lagi aku ulang tahun. Datang, ya. Kita main, makan kue, dan tiup lilin bersama.' },
      { name: 'Untuk remaja dan dewasa', text: 'Satu tahun lagi terlewati, dan rasanya kurang lengkap tanpa kalian. Datang, ya. Kita makan, mengobrol, dan merayakannya bersama.' },
      { name: 'Islami', text: 'Assalamu’alaikum warahmatullahi wabarakatuh. Sebagai rasa syukur atas bertambahnya usia, kami mengundang Bapak, Ibu, dan Saudara untuk hadir dan berdoa bersama.' },
    ],
    closing: 'Kehadiran dan doa kalian adalah hadiah terbaik.',
    quotes: [{ name: 'Doa umum', text: 'Usia bertambah satu. Semoga sehat, rezeki, dan bahagianya ikut bertambah.', by: '' }],
    events: ['Pesta ulang tahun', 'Makan bersama', 'Doa bersama'],
    noun: 'ulang tahun',
  },
  aqiqah: {
    openings: [
      { name: 'Islami', text: 'Assalamu’alaikum warahmatullahi wabarakatuh. Dengan penuh syukur atas kelahiran buah hati kami, kami mengundang Bapak, Ibu, dan Saudara untuk hadir di acara aqiqah dan mendoakannya bersama.' },
      { name: 'Santai', text: 'Keluarga kami bertambah satu, dan rumah jadi lebih ramai. Datang, ya. Kita bersyukur, berdoa, dan makan bersama.' },
    ],
    closing: 'Kehadiran dan doa Bapak, Ibu, dan Saudara sangat berarti bagi kami dan buah hati kami.',
    quotes: [{ name: 'Doa untuk anak', text: 'Semoga ia tumbuh sehat, berbakti kepada orang tua, dan bermanfaat bagi sesama.', by: '' }],
    events: ['Aqiqah', 'Doa bersama', 'Makan bersama'],
    noun: 'aqiqah',
  },
  khitanan: {
    openings: [
      { name: 'Islami', text: 'Assalamu’alaikum warahmatullahi wabarakatuh. Dengan memohon rahmat Allah, kami mengundang Bapak, Ibu, dan Saudara untuk hadir di tasyakuran khitanan putra kami.' },
      { name: 'Dari anaknya', text: 'Aku sudah berani khitan, lho. Datang ke rumah, ya. Kita makan bersama, dan tolong doakan aku jadi anak yang saleh.' },
    ],
    closing: 'Kehadiran dan doa Bapak, Ibu, dan Saudara adalah hadiah terbaik untuk putra kami.',
    quotes: [{ name: 'Doa untuk anak', text: 'Semoga ia menjadi anak yang saleh, sehat, dan berbakti kepada orang tua.', by: '' }],
    events: ['Tasyakuran khitanan', 'Pengajian', 'Hiburan'],
    noun: 'khitanan',
  },
};
/** Whom the invitation is about: a couple, or one person. */
export const honored = (data: Pick<InvitationData, 'nick1' | 'nick2'>) => [data.nick1, data.nick2].filter(Boolean).join(' & ');
/** "Undangan ulang tahun Dara" */
export const invitationTitle = (data: Pick<InvitationData, 'nick1' | 'nick2'>, kind: MadeKind) => `Undangan ${KIND_WORDS[kind].noun} ${honored(data)}`;

export const emptyEvent = (name = 'Akad nikah'): InvitationEvent => ({ name, date: '', start: '', end: '', place: '', address: '', map: '' });
export const emptyInvitation = (kind: MadeKind = 'nikah'): InvitationData => ({ age: '', born: '', nick1: '', nick2: '', full1: '', full2: '', parents1: '', parents2: '', opening: KIND_WORDS[kind].openings[0]!.text, closing: KIND_WORDS[kind].closing, look: 'hijab', quote: '', quoteBy: '', note: '', also: '', rsvp: '', zone: 'WIB', events: [emptyEvent(KIND_WORDS[kind].events[0])] });
export const SAMPLE_INVITATION: InvitationData = {
  age: '', born: '', nick1: 'Ayu', nick2: 'Bima', full1: 'Ayu Larasati', full2: 'Bima Prakoso', parents1: 'Putri Bapak Contoh dan Ibu Contoh', parents2: 'Putra Bapak Misal dan Ibu Misal', opening: OPENINGS.umum, closing: CLOSING, look: 'hijab', quote: QUOTES.umum.text, quoteBy: '', note: 'Kami senang kalau tamu berbusana warna hijau atau krem.', also: 'Keluarga besar Bapak Contoh\nKeluarga besar Bapak Misal', rsvp: '', zone: 'WIB',
  events: [{ name: 'Akad nikah', date: '2027-06-12', start: '08:00', end: '10:00', place: 'Masjid Contoh', address: 'Jl. Contoh No. 1, Kota Contoh', map: '' }, { name: 'Resepsi', date: '2027-06-12', start: '11:00', end: '', place: 'Gedung Contoh', address: 'Jl. Contoh No. 2, Kota Contoh', map: '' }],
};

/** Made-up people for the examples. A birthday has a different guest of honour in each design. */
const PARTY = (age: string, nick1: string, full1: string, parents1: string, opening: number, note: string): InvitationData => ({ ...emptyInvitation('ulang-tahun'), age, nick1, full1, parents1, opening: KIND_WORDS['ulang-tahun'].openings[opening]!.text, note, quote: KIND_WORDS['ulang-tahun'].quotes[0]!.text, events: [{ name: 'Pesta ulang tahun', date: '2027-06-12', start: '15:30', end: '18:00', place: 'Kedai Contoh', address: 'Jl. Contoh No. 7, Kota Contoh', map: '' }] });
const CHILD = (kind: 'aqiqah' | 'khitanan', nick1: string, full1: string, parents1: string, opening: number, note: string, born = ''): InvitationData => ({ ...emptyInvitation(kind), born, nick1, full1, parents1, opening: KIND_WORDS[kind].openings[opening]!.text, note, quote: KIND_WORDS[kind].quotes[0]!.text, events: [{ name: KIND_WORDS[kind].events[0]!, date: '2027-06-12', start: kind === 'aqiqah' ? '16:00' : '09:00', end: '', place: 'Rumah kami', address: 'Jl. Contoh No. 3, Kota Contoh', map: '' }] });
const CHILDREN: Partial<Record<InvitationModel, InvitationData>> = {
  selimut: CHILD('aqiqah', 'Hanif', 'Hanif Contoh', 'Putra Bapak Contoh dan Ibu Contoh', 0, 'Mohon tidak mencium bayi dulu, ya. Terima kasih.', '2027-05-29'),
  bulan: CHILD('aqiqah', 'Aisyah', 'Aisyah Contoh', 'Putri Bapak Contoh dan Ibu Contoh', 1, 'Bayi biasanya tidur jam empat sore. Pelan-pelan, ya.', '2027-05-29'),
  gantung: CHILD('aqiqah', 'Zafran', 'Zafran Contoh', 'Putra Bapak Contoh dan Ibu Contoh', 0, '', '2027-05-29'),
  ubin: CHILD('khitanan', 'Fathan', 'Fathan Contoh', 'Putra Bapak Contoh dan Ibu Contoh', 0, ''),
  arakan: CHILD('khitanan', 'Bagas', 'Bagas Contoh', 'Putra Bapak Contoh dan Ibu Contoh', 1, 'Arak-arakan mulai dari depan masjid pukul sembilan.'),
  sarung: CHILD('khitanan', 'Ilham', 'Ilham Contoh', 'Putra Bapak Contoh dan Ibu Contoh', 1, 'Bapak-bapak boleh pakai sarung andalannya.'),
};
export const sampleOf = (model: InvitationModel): InvitationData => CHILDREN[model] ?? (model === 'angka' ? PARTY('21', 'Nadia', 'Nadia Contoh', '', 1, 'Pakai baju merah muda atau merah, ya.') : model === 'lilin' ? PARTY('6', 'Dara', 'Dara Contoh', 'Putri Bapak Contoh dan Ibu Contoh', 0, 'Kakak dan adik boleh ikut. Pakai baju yang nyaman untuk bermain.') : model === 'karcis' ? PARTY('30', 'Rafa', 'Rafa Contoh', '', 1, 'Bawa cerita lucu tentang Rafa. Yang paling lucu dapat hadiah.') : { ...SAMPLE_INVITATION, look: modelLook(model) });

export const INVITATION_LIMITS = { nick: 24, full: 60, parents: 90, opening: 400, closing: 300, event: 30, place: 70, address: 160, map: 500, quote: 400, quoteBy: 60, note: 300, also: 500, events: 3 } as const;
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

/** An Indonesian mobile number as WhatsApp wants it. Empty stays empty, anything else gives null. */
export function rsvpNumber(value: string): string | null {
  const digits = value.replace(/[\s().+-]/g, '');
  if (!digits) return '';
  const number = digits.replace(/^(?:62|0)(?=8)/, '');
  return /^8\d{7,11}$/.test(number) ? `62${number}` : null;
}
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|id|xyz|site|top|link|click|me|io|co|ly|shop|online|app|dev)\b/i;
export type InvitationProblem = { field: string; message: string };

const realDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
/** Reads what the form sent. The first problem names its field, so the form can jump to it. */
export function readInvitation(input: unknown, kind: MadeKind = 'nikah'): { valid: true; value: InvitationData } | { valid: false } & InvitationProblem {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const text = (value: unknown, limit: number, lines = false) => (typeof value === 'string' ? value.normalize('NFC').replace(lines ? /[^\S\n]+/g : /\s+/g, ' ').replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').trim().slice(0, limit) : '');
  const L = INVITATION_LIMITS;
  const wedding = kind === 'nikah';
  const born = kind === 'aqiqah' ? text(source.born, 10) : '';
  const value: InvitationData = {
    age: kind === 'ulang-tahun' ? text(source.age, 3) : '', born, nick1: text(source.nick1, L.nick), nick2: wedding ? text(source.nick2, L.nick) : '', full1: text(source.full1, L.full), full2: wedding ? text(source.full2, L.full) : '',
    parents1: text(source.parents1, L.parents), parents2: wedding ? text(source.parents2, L.parents) : '', opening: text(source.opening, L.opening, true), closing: text(source.closing, L.closing, true),
    look: typeof source.look === 'string' && source.look in LOOKS ? (source.look as Look) : 'hijab', quote: text(source.quote, L.quote, true), quoteBy: text(source.quoteBy, L.quoteBy), note: text(source.note, L.note, true), also: text(source.also, L.also, true).replace(/\n{2,}/g, '\n'), rsvp: '', zone: source.zone === 'WITA' || source.zone === 'WIT' ? source.zone : 'WIB', events: [],
  };
  const fail = (field: string, message: string) => ({ valid: false as const, field, message });
  if (!value.nick1) return fail('nick1', wedding ? 'Isi nama panggilan mempelai wanita.' : kind === 'ulang-tahun' ? 'Isi nama yang berulang tahun.' : 'Isi nama panggilan anak.');
  if (kind === 'ulang-tahun' && !/^([1-9]\d?|1[01]\d)$/.test(value.age)) return fail('age', 'Isi usianya dengan angka, 1 sampai 119.');
  if (born && !realDate(born)) return fail('born', 'Tanggal lahirnya belum benar.');
  if (wedding && !value.nick2) return fail('nick2', 'Isi nama panggilan mempelai pria.');
  const events = Array.isArray(source.events) ? source.events.slice(0, L.events) : [];
  if (!events.length) return fail('events', 'Isi paling sedikit satu acara.');
  for (const [index, raw] of events.entries()) {
    const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const at = (key: string) => `events.${index}.${key}`;
    const event = { name: text(row.name, L.event) || 'Acara', date: text(row.date, 10), start: text(row.start, 5), end: text(row.end, 5), place: text(row.place, L.place), address: text(row.address, L.address), map: '' };
    if (!realDate(event.date)) return fail(at('date'), `Isi tanggal ${event.name.toLowerCase()}.`);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(event.start)) return fail(at('start'), `Isi jam mulai ${event.name.toLowerCase()}.`);
    if (event.end && !/^([01]\d|2[0-3]):[0-5]\d$/.test(event.end)) return fail(at('end'), 'Jam selesainya belum benar.');
    if (!event.place) return fail(at('place'), `Isi tempat ${event.name.toLowerCase()}.`);
    const map = safeMap(typeof row.map === 'string' ? row.map.trim().slice(0, L.map) : '');
    if (map === null) return fail(at('map'), 'Tautannya harus dari Google Maps. Boleh dikosongkan.');
    value.events.push({ ...event, map });
  }
  const rsvp = rsvpNumber(typeof source.rsvp === 'string' ? source.rsvp.slice(0, 30) : '');
  if (rsvp === null) return fail('rsvp', 'Nomornya belum benar. Contoh: 0812 3456 7890.');
  value.rsvp = rsvp;
  const written: Array<[string, string]> = [...(['nick1', 'nick2', 'full1', 'full2', 'parents1', 'parents2', 'opening', 'closing', 'quote', 'quoteBy', 'note', 'also'] as const).map((key): [string, string] => [key, value[key]]), ...value.events.flatMap((event, index) => (['name', 'place', 'address'] as const).map((key): [string, string] => [`events.${index}.${key}`, event[key]]))];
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
/** Opens Google Calendar with the event filled in. Without an end time it takes two hours. */
export function calendarLink(event: InvitationEvent, zone: InvitationZone, couple: string): string {
  const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const from = startsAt(event, zone), end = event.end ? Date.parse(`${event.date}T${event.end}:00${ZONES[zone]}`) : 0;
  const query = new URLSearchParams({ action: 'TEMPLATE', text: `${event.name} ${couple}`, dates: `${stamp(from)}/${stamp(end > from ? end : from + 7_200_000)}`, location: [event.place, event.address].filter(Boolean).join(', ') });
  return `https://calendar.google.com/calendar/render?${query}`;
}
export const rsvpLink = (data: Pick<InvitationData, 'rsvp' | 'nick1' | 'nick2'>, coming: boolean, guest: string, kind: MadeKind = 'nikah') => `https://wa.me/${data.rsvp}?text=${encodeURIComponent(`Halo, saya ${guest || '...'}. ${coming ? 'Saya akan hadir' : 'Mohon maaf, saya berhalangan hadir'} di ${KIND_WORDS[kind].noun} ${honored(data)}.`)}`;
/** The guest's name travels after the # sign, so it never reaches a server. */
export const guestLink = (address: string, guest: string) => `${address}#${encodeURIComponent(guest.trim().replace(/\s+/g, ' ').slice(0, 60))}`;
export const guestFrom = (hash: string) => { try { return decodeURIComponent(hash.replace(/^#/, '')).replace(/\s+/g, ' ').trim().slice(0, 60); } catch { return ''; } };
