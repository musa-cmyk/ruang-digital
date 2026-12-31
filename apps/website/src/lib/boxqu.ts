import { unstable_cache } from 'next/cache';
import { INVITATION_KINDS, INVITATION_MODELS, findModel, kindOfModel, kindTags, MODELS, modelTags, POPULAR, priceBook, searchIndex, tagsFromText, TEMPLATE_CODES, workTags, type Findable, type TagId } from '@ruang-digital/business';
import { callDatabase } from './database';
import { getPrices } from './prices';
import { getWorks } from './portfolio';
import { small } from './small';
import { getProducts } from './store';

export type BoxKind = 'TEMPLATE' | 'UNDANGAN' | 'JURNAL' | 'APLIKASI' | 'LAINNYA';
/** One card in the store room. `price` null means free. */
export interface BoxCard { id: string; kind: BoxKind; title: string; note: string; /** What the owner wrote about it, shown under the name. */ own?: string | null; picture: string | null; tall: boolean; href: string | null; price: number | null; /** Can be downloaded without a key. */ free?: boolean; /** An example without files of its own: we make it to order. */ made?: boolean }
export interface BoxPage { total: number; items: BoxCard[]; /** What we think was meant, when something was typed wrong. */ meant: string | null; /** Subjects to look further. */ tags: TagId[] }
export const BOX_PAGE = 12;
interface Row { code: string; kind: BoxKind; title: string; summary: string | null; picture: string | null; link: string | null; price?: number | null; ready?: boolean }

const stored = (path: string) => `${process.env.SUPABASE_URL?.replace(/\/$/, '')}/storage/v1/object/public/portfolio/${path}`;
const shipped = (code: string) => (TEMPLATE_CODES.includes(code) ? `/kecil/contoh/model-${code.toLowerCase()}.webp` : null);
export const boxPicture = (row: Pick<Row, 'code' | 'picture'>) => (row.picture ? stored(row.picture) : shipped(row.code));

/** What the site knows by itself: templates, invitations, products and free apps. They take turns, so the first dozen shows some of each. */
async function known(): Promise<BoxCard[]> {
  const [products, works, prices] = await Promise.all([getProducts().catch(() => []), getWorks().catch(() => []), getPrices()]);
  const priceOf = priceBook(prices);
  const groups: BoxCard[][] = [
    TEMPLATE_CODES.map((code) => { const model = findModel(code)!; return { id: code, kind: 'TEMPLATE', title: model.name, note: `Template ${code}`, picture: shipped(code), tall: false, href: `/model/${code.toLowerCase()}`, price: priceOf(code).price }; }),
    INVITATION_MODELS.map((model) => ({ id: `undangan-${model.id}`, kind: 'UNDANGAN', title: model.name, note: INVITATION_KINDS.find((kind) => kind.id === kindOfModel(model.id))!.title, picture: `/kecil/contoh/undangan/${model.id}.webp`, tall: true, href: `/undangan/contoh/${model.id}`, price: model.free ? null : priceOf('UNDANGAN-BASIC').price })),
    products.map((product) => ({ id: `produk-${product.slug}`, kind: 'JURNAL', title: product.name, note: 'Buku dan jurnal', picture: product.cover && small(product.cover), tall: true, href: `/etalase/${product.slug}`, price: product.promo_price ?? product.price })),
    works.filter((work) => work.is_free && work.live_url).map((work) => ({ id: `karya-${work.slug}`, kind: 'APLIKASI', title: work.title, note: work.category === 'android' ? 'Aplikasi Android' : 'Aplikasi di browser', picture: small(work.image), tall: false, href: `/portfolio/${work.slug}`, price: null })),
  ];
  return Array.from({ length: Math.max(...groups.map((group) => group.length)) }, (_, index) => groups.flatMap((group) => group[index] ?? [])).flat();
}

const made = (): BoxCard[] => MODELS.filter((model) => !TEMPLATE_CODES.includes(model.code)).map((model) => { const code = model.code.toLowerCase(); return { id: model.code, kind: 'TEMPLATE', title: model.name, note: '', picture: `/kecil/contoh/model-${code}.webp`, tall: false, href: `/model/${code}`, price: null, made: true }; });
const own = (row: Row): BoxCard => ({ id: row.code, kind: row.kind, title: row.title, note: row.summary ?? row.code, own: row.summary, picture: boxPicture(row), tall: row.kind === 'UNDANGAN' || row.kind === 'JURNAL', href: row.link, price: row.price ?? null, free: Boolean(row.ready) && !row.price });
/** What a card is about, in the words of the tags. */
function about(card: BoxCard): Pick<Findable, 'tags' | 'words'> {
  if (card.id.startsWith('undangan-')) return kindTags(kindOfModel(card.id.slice(9) as Parameters<typeof kindOfModel>[0]));
  const known = /^(produk|karya)-/.test(card.id) ? workTags(card.id.slice(card.id.indexOf('-') + 1)) : modelTags(card.id);
  return known.tags.length ? known : { tags: tagsFromText(`${card.title} ${card.note}`), words: [] };
}

const ask = (kind: BoxKind | null, words: string, start: number, size: number) => callDatabase<{ total: number; items: Row[] }>('get_box', { p_kind: kind, p_query: words, p_offset: start, p_limit: size });
/** Plain browsing is kept for five minutes; what a visitor types is asked fresh. */
const browse = unstable_cache((kind: BoxKind | null, start: number, size: number) => ask(kind, '', start, size), ['boxqu-1'], { revalidate: 300 });

/** Everything put in from the control app, up to a few hundred. */
async function putIn(): Promise<Row[]> {
  const rows: Row[] = [];
  for (let start = 0; start < 480; start += 48) { const page = await browse(null, start, 48); rows.push(...page.items); if (rows.length >= page.total || page.items.length === 0) break; }
  return rows;
}
/** Building the index costs a few milliseconds, so one is kept as long as the list stays the same. */
let kept: { list: string; find: ReturnType<typeof searchIndex<BoxCard & Findable>> } | null = null;
async function lookup(words: string) {
  const [rows, all] = await Promise.all([putIn().catch((error) => { console.error('box_unavailable', error instanceof Error ? error.message : 'unknown'); return []; }), known()]);
  const cards = [...rows.map(own), ...all, ...made()], list = cards.map((card) => `${card.id}:${card.title}:${card.price}`).join('|');
  if (kept?.list !== list) kept = { list, find: searchIndex(cards.map((card) => ({ ...card, ...about(card) }))) };
  return kept.find(words);
}

/** One page of cards. What was put in from the control app comes first, then what the site already has. A search puts the best match first. */
export async function searchBox(kind: BoxKind | null, query: string, start: number, size = BOX_PAGE): Promise<BoxPage> {
  const found = query.trim() ? await lookup(query) : null;
  if (found) {
    const cards = found.items.filter((card) => !kind || card.kind === kind);
    return { total: cards.length, meant: found.meant, tags: found.tags.length ? found.tags : POPULAR, items: cards.slice(start, start + size).map(({ tags: _tags, words: _words, ...card }) => card) };
  }
  const [rows, all] = await Promise.all([browse(kind, start, size).catch((error) => { console.error('box_unavailable', error instanceof Error ? error.message : 'unknown'); return { total: 0, items: [] }; }), known()]);
  const rest = all.filter((card) => !kind || card.kind === kind), from = Math.max(0, start - rows.total);
  return { total: rows.total + rest.length, meant: null, tags: POPULAR, items: [...rows.items.map(own), ...rest.slice(from, from + size - rows.items.length)] };
}

export const isBoxKind = (value: unknown): value is BoxKind => typeof value === 'string' && ['TEMPLATE', 'UNDANGAN', 'JURNAL', 'APLIKASI', 'LAINNYA'].includes(value);
/** "k7mq 2xwp9htd" becomes "K7MQ-2XWP-9HTD". */
export const readKey = (value: unknown): string | null => { const plain = typeof value === 'string' ? value.toUpperCase().replace(/[^0-9A-Z]/g, '') : ''; return /^[2-9A-HJ-NP-Z]{12}$/.test(plain) ? plain.replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3') : null; };

export type OpenedBox = { status: 'UNKNOWN' | 'RATE_LIMITED' } | { status: 'OK'; holder: string; number: number; all_templates: boolean; codes: string[]; items: Array<Row & { size: number | null; ready: boolean }> };
export const openBox = (token: string, ip: string) => callDatabase<OpenedBox>('open_box', { p_token: token, p_ip_hash: ip });
export const takeFromBox = (token: string | null, code: string, ip: string) => callDatabase<{ status: 'UNKNOWN' | 'RATE_LIMITED' | 'USED_UP' | 'NOT_HERE' } | { status: 'OK'; path: string; name: string }>('take_from_box', { p_token: token, p_code: code, p_ip_hash: ip });

/** An address of the closed bucket that works for one minute. */
export async function fileAddress(path: string, name: string): Promise<string> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, ''), key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('database_not_configured');
  const response = await fetch(`${url}/storage/v1/object/sign/boxqu/${path}`, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(9000), headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` }, body: JSON.stringify({ expiresIn: 60 }) });
  if (!response.ok) throw new Error(`box_file_${response.status}`);
  const { signedURL } = (await response.json()) as { signedURL?: string };
  if (!signedURL) throw new Error('box_file_unsigned');
  return `${url}/storage/v1${signedURL}&download=${encodeURIComponent(name)}`;
}
