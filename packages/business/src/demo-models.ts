/**
 * @file packages/business/src/demo-models.ts
 * @description Free demos: how a visitor's own business name, town and WhatsApp number go into each complete website model.
 * The page is changed as text before it opens, so the names inside its own scripts follow too.
 */

import { MODELS, type Model } from './models';

/** In what is written back: {n} the name, {N} in capitals, {l} in small letters, {s} a short form for giant letters, {S} the same in capitals, {k} the town. */
interface Fill { words: Array<[from: string, to: string]>; town?: Array<[from: string, to: string]>; raw?: Array<[from: RegExp, to: string]>; /** The heading may be replaced by the visitor's own sentence. */ title?: RegExp; /** Put around that sentence, where the heading's own lines are very large. */ wrap?: [string, string]; /** A word that stands before a small ® sign. */ giant?: string }

const first = (tag = '<h1[^>]*>') => new RegExp(`(${tag})[\\s\\S]*?(</h1>)`);

/** Keyed by the page's file name. */
const FILLS: Record<string, Fill> = {
  'rak-perawatan': { words: [['Sekar Embun', '{n}']], title: first() },
  'penjaga-suluh': { words: [['Suluh', '{n}']], raw: [[/(<h1 aria-label="[^"]*")>[\s\S]*?(<\/h1>)/, '$1 style="font-size:min(calc(205vw / {count}),45vw,50vh);white-space:nowrap">{letters}$2']] },
  'rumah-makan': { words: [['Munthu', '{n}'], ['MUNTHU', '{N}']], town: [['Jakarta Selatan', '{k}'], ['Senopati', 'Contoh']], raw: [[/<p>Artinya ulekan[\s\S]*?<\/p>/, '<p>Datang dengan lapar, pulang dengan kenyang.</p>']], title: first(), wrap: ['<span style="display:block;font-size:.62em;line-height:1.05;max-width:11ch;text-wrap:balance">', '</span>'] },
  'toko-roti': { words: [['Semola Bakery Ltd.', '{n}'], ['Semola', '{n}']] },
  barbershop: { words: [['Sisiran Barbershop', '{n}'], ['Sisiran', '{n}'], ['SISIRAN', '{S}']], town: [['Blok M, Depok, dan Bintaro', '{k}']] },
  'rental-mobil': { words: [['Kencana Rental', '{n}'], ['Kencana', '{n}']], town: [['Yogyakarta', '{k}'], ['Dari Jogja', 'Dari {k}']], title: first() },
  'kos-bulanan': { words: [['Jl. Kenari Raya', 'Jl. Contoh Raya'], ['Kos Kenari Bandung', '{n}'], ['Kos Kenari', '{n}'], ['Kenari', '{n}']], town: [['Bandung', '{k}']], title: first() },
  'booking-lapangan': { words: [['Arena Tujuh', '{n}']], town: [['Cipayung, Jakarta Timur', '{k}'], ['Cipayung', '{k}']] },
  'jual-sewa-properti': { words: [['Pendopo Properti', '{n}'], ['Pendopo', '{n}']], town: [['Jl. Contoh No. 1, Jakarta Selatan', 'Jl. Contoh No. 1, {k}']], title: first() },
  'open-trip': { words: [['PT Contoh Tamasya', '{n}'], ['Tamasya', '{n}']] },
  'klinik-gigi': { words: [['Pearlmint Dental Studio', '{n}'], ['Pearlmint Dental', '{n}'], ['Pearlmint', '{n}'], ['pearlmint', '{l}']] },
  'profil-sekolah': { words: [['SMA Binar Pagi', '{n}']], town: [['Kota Contoh', '{k}']] },
  'wisata-bali': { words: [['Tim lawang®', 'Tim {n}'], ['lawang® Bali', '{n}'], ['lawang®', '{n}']], giant: 'lawang' },
  'peluncuran-hp': { words: [['Rawit Satu', '{n}'], ['Tombol Rawit', 'Tombol Utama'], ['Rawit', '{n}']], raw: [[/(<span class="pembuka__kiri"[^>]*>)Kecil-Kecil/, '$1Kenalkan'], [/(<span class="pembuka__kanan"[^>]*>)Cabai Rawit/, '$1{s}'], [/Kecil-kecil cabai rawit\. /g, ''], [/Cabai rawit itu kecil, tapi/g, 'Ukurannya kecil, tapi'], [/ setelah menggigit sekali/g, '']] },
  'kamera-saku': { words: [['Nara Saku-8', '{n} Saku-8'], ['1 Nara Saku-8', '1 {n} Saku-8'], ['Nara 400', '{n} 400'], ['Nara', '{n}'], ['NARA', '{S}']] },
  'portofolio-desainer': { words: [['Bagas Satya', '{n}'], ['Bagas', '{n}']], town: [['Bandung', '{k}']] },
  'persiapan-ujian': { words: [['Drillia', '{n}']], raw: [[/(<p class="wordmark"[^>]*--letters: )7("[^>]*>)[\s\S]*?(<\/p>)/, '$1{count}$2{word}$3']] },
  'kebun-dan-ternak': { words: [['Lereng Fajar', '{n}'], ['lereng fajar', '{l}']], title: first() },
  'kirim-berkas': { words: [['Hantara B.V.', '{n}'], ['Hantara', '{n}'], ['hantara', '{l}']], title: first() },
  'klub-lari': { words: [['Saturday Striders', '{n}'], ['@saturdaystriders', '@{h}']], raw: [[/(<span class="fill" style="--len:)8(">)Saturday(<\/span>)/g, '$1{len1}$2{w1}$3'], [/(<span class="fill" style="--len:)8(">)Striders(<\/span>)/g, '$1{len2}$2{more}$3']] },
  'kedai-kopi': { words: [['Selaras Kopi', '{n}'], ['Selaras', '{n}']], town: [['Bandung, Jawa Barat', '{k}'], ['Bandung', '{k}'], ['Jl. Dago Atas', 'Jl. Contoh'], ['Dago', '{k}']], title: first() },
  'klub-kreatif': { words: [['kirana® Club', '{n}'], ['kirana®', '{n}'], ['Halo kirana', 'Halo {n}'], ['Kirana', '{n}']], giant: 'kirana', town: [['Bandung', '{k}']] },
  'studio-merek': { words: [['sketsa® Studio', '{n}'], ['sketsa®', '{n}']], giant: 'sketsa' },
  'studio-retro': { words: [['Retroka Studio', '{n}'], ['Retroka', '{n}'], ['retroka', '{l}']] },
  'studio-stiker': { words: [['Alun Studio', '{n}'], ['Alun', '{n}']] },
  'sekolah-desain': { words: [['Gridia', '{n}'], ['gridia', '{l}']] },
  'rumah-mewah': { words: [['Lumora Homes', '{n}'], ['Lumora', '{n}']] },
  'toko-pakaian': { words: [['@brightloom.studio', '@{h}'], ['Brightloom Studio', '{n}'], ['Brightloom', '{n}']], title: first() },
  'toko-kucing': { words: [['Mpuskita', '{n}'], ['mpuskita', '{l}']], town: [['Bandung', '{k}']], raw: [[/mpus<span>kita<\/span>/g, '{l}']] },
  'festival-cahaya': { words: [['Lumenbay Festival Foundation', '{n}'], ['Lumenbay', '{n}']] },
  'pasar-malam': { words: [['Pasar Malam', '{n}']], raw: [[/(<h1 class="hero-title"><span data-m="[^"]*">)Pasar(<\/span>)[\s\S]*?(<\/h1>)/, '$1{s}$2$3'], [/(<p class="papan"[^>]*>)[\s\S]*?(<\/p>)/, '$1{s}$2']] },
  'konsol-gim': { words: [['Kotabit', '{n}'], ['KOTABIT', '{N}']] },
  'energi-angin': { words: [['PUTAR', '{S}']] },
  'studio-foto-produk': { words: [['Kilau Studio', '{n}'], ['KILAU', '{S}']] },
  'motor-gurun': { words: [['PASIRA', '{S}'], ['Pasira T9', '{n}'], ['Pasira', '{n}']] },
  'portofolio-ilustrator': { words: [["'Mira'", "'{w1}'"], ["'Vale'", "'{w2}'"], ['Mira Vale', '{n}']] },
  'poster-bergerak': { words: [['Gerakin', '{n}']] },
  'studio-digital': { words: [['Gagasan', '{n}']], title: first() },
  'portofolio-developer': { words: [['Raka Pratama', '{n}'], ['raka.dev', '{l}'], ['Raka', '{n}']], raw: [[/raka(<\/span>)<span class="text-soft">\.dev<\/span>/g, '{l}$1']] },
  'firma-arsitek': { words: [['Lintang Architects', '{n}'], ['Lintang Arc', '{n}']], title: first() },
  'jaringan-energi': { words: [['Nyala Grid', '{n}']] },
  'training-5r': { words: [['5R XR', '{n}']] },
};
/** These four live in the site itself (components/model/sites.tsx). */
const BUILT_IN = ['W-1', 'W-2', 'W-3', 'T-1'];

/** Websites only. The effects collection is not a site, and apps come later. */
export const DEMO_MODELS: Model[] = MODELS.filter((model) => /^[WT]-/.test(model.code) && (BUILT_IN.includes(model.code) || (model.page && FILLS[model.page])));
export const canDemo = (code: string | null | undefined) => DEMO_MODELS.some((model) => model.code === code);
export const demoTitle = (model: Model) => BUILT_IN.includes(model.code) || Boolean(model.page && FILLS[model.page]?.title);

export const DEMO_LIMIT = 3;
export const DEMO_MONTHS = 3;

/** A name that is safe inside a page and inside a script. Links are refused, because the name also travels in an email. */
export function tidyName(value: unknown, max = 28): string | null {
  const text = (typeof value === 'string' ? value : '').normalize('NFC').replace(/['’‘`]/g, '’').replace(/\s+/g, ' ').trim();
  if (text.length < 2 || text.length > max || !/\p{L}/u.test(text)) return null;
  if (/[^\p{L}\p{M}\p{N} &.,’()+!?:-]/u.test(text) || /https?|www\.|\.(com|net|org|id|co|xyz|site|link|info|biz)\b|:\S*\//i.test(text)) return null;
  return text;
}
export interface DemoValues { name: string; town: string; phone?: string | null; title?: string | null }

const LEFT = '(?<![\\w\\-./#@])', RIGHT = '(?![\\w\\-/@]|\\.\\w)';
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (text: string) => text.replace(/[<>"`\\]/g, '').replace(/'/g, '’');
/** Giant letters carry about this many characters. */
export function shortName(name: string, room = 12): string {
  if (name.length <= room) return name;
  const words = name.split(' '); let short = words[0]!;
  for (const word of words.slice(1)) { if (`${short} ${word}`.length > room) break; short += ` ${word}`; }
  return short.replace(/[&,.-]+$/, '').trim();
}

/**
 * Runs before anything else in the page. The models only announce where a button would go; here the WhatsApp ones really open,
 * with the visitor's own number. A photo that does not arrive takes our copy, and links to a part of the page stay in the page.
 */
const HELPER = `(function(v){
var go=window.open.bind(window);
var own=function(u){try{var x=new URL(String(u),'https://x.invalid');if(!/(^|\\.)(wa\\.me|whatsapp\\.com)$/.test(x.hostname))return null;var t=x.searchParams.get('text')||'';v.pairs.forEach(function(p){t=t.split(p[0]).join(p[1])});return 'https://wa.me/'+v.wa+(t?'?text='+encodeURIComponent(t):'')}catch(e){return null}};
window.rdOpen=function(u){var g=v.wa&&own(u);if(g)go(g,'_blank','noopener');return !!g};
addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented)return;e.preventDefault();var n=decodeURIComponent(a.getAttribute('href').slice(1)),t=n&&document.getElementById(n);if(t)t.scrollIntoView({behavior:'smooth'});else if(!n||n==='top')scrollTo({top:0,behavior:'smooth'})});
var swap=function(i){var m=/images\\.unsplash\\.com\\/(photo-[\\w-]+)/.exec(i.currentSrc||i.src||'');if(!m||i.dataset.rd)return;i.dataset.rd='1';i.removeAttribute('srcset');var p=i.closest('picture');p&&p.querySelectorAll('source').forEach(function(s){s.remove()});i.src=v.site+'/api/foto/'+m[1]};
document.addEventListener('error',function(e){if(e.target&&e.target.tagName==='IMG')swap(e.target)},true);
addEventListener('load',function(){document.querySelectorAll('img').forEach(function(i){if(i.complete&&!i.naturalWidth&&i.src)swap(i)})});
})`;

interface Facts { name: string; wa: string; site: string; pairs: Array<[string, string]> }
/** The helper goes first in the page, and the note about WhatsApp makes way for the real thing. */
function dress(html: string, facts: Facts): string {
  const script = `<script>${HELPER}(${JSON.stringify(facts).replace(/</g, '\\u003c')})</script>`;
  return html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${facts.name.replace(/&/g, '&amp;')}</title>`).replace(/<head[^>]*>/i, (head) => head + script).replace('const bilang=u=>{', () => 'const bilang=u=>{if(window.rdOpen&&rdOpen(u))return;');
}
/** A page we made by hand for one client. */
export const dressPage = (html: string, values: { name: string; phone?: string | null }, site: string) => dress(html, { name: plain(values.name), wa: values.phone?.replace(/\D/g, '') ?? '', site, pairs: [] });

/** The complete page of a model with the visitor's own details in it. */
export function fillPage(html: string, page: string, values: DemoValues, site: string): string {
  const fill = FILLS[page];
  if (!fill) return html;
  const name = plain(values.name), short = shortName(name), [one, ...rest] = name.split(' ');
  const say = (text: string) => text.replace(/\{(\w+)\}/g, (whole, key: string) => ({
    n: name, N: name.toUpperCase(), l: name.toLowerCase(), s: short, S: short.toUpperCase(), k: plain(values.town), w1: one!, w2: rest.join(' '), h: name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), more: shortName(rest.join(' ')), len1: String(Math.max(4, one!.length)), len2: String(Math.max(4, shortName(rest.join(' ')).length)),
    word: [...short].map((letter, index) => `<span style="--word: ${index}">${letter === ' ' ? '&nbsp;' : letter}</span>`).join(''),
    count: String(Math.max(5, short.length)),
    letters: [...short.toUpperCase()].map((letter, index) => `<span style="--n:${index}">${letter === ' ' ? '&nbsp;' : letter}</span>`).join(''),
  } as Record<string, string>)[key] ?? whole);
  let out = html;
  for (const [from, to] of fill.raw ?? []) out = out.replace(from, (...found) => say(to).replace(/\$(\d)/g, (_, index: string) => String(found[Number(index)] ?? '')));
  if (fill.giant) {
    out = out.replace(new RegExp(`(--len:)([\\d.]+)([^>]*>)(?=${fill.giant}<)`, 'g'), (_, head: string, count: string, mid: string) => `${head}${Math.max(Number(count) * 0.8, Number(count) * short.length / (fill.giant!.length + 0.6) * (Number(count) < 8 ? 1.22 : 1)).toFixed(2)}${mid}`);
    out = out.split(`${fill.giant}<span class="reg">®</span>`).join(short);
  }
  if (fill.title && values.title) out = out.replace(fill.title, (_, open: string, close: string) => `${open}${fill.wrap?.[0] ?? ''}${plain(values.title!).replace(/&/g, '&amp;')}${fill.wrap?.[1] ?? ''}${close}`);
  for (const [from, to] of [...fill.words, ...(fill.town ?? [])]) {
    const wanted = say(to);
    // Giant names measure themselves by a letter count written in the page.
    out = out.replace(new RegExp(`(--(?:len|letters):\\s*)([\\d.]+)([^>]*>)${escaped(from)}(?=<)`, 'g'), (_, head: string, count: string, mid: string) => `${head}${Math.max(Number(count) * 0.8, Number(count) * short.length / from.length).toFixed(2)}${mid}${from === from.toLowerCase() ? short.toLowerCase() : short}`);
    out = out.replace(new RegExp(/^['@]/.test(from) ? escaped(from) : `${LEFT}${escaped(from)}${RIGHT}`, 'g'), () => wanted);
  }
  const wa = values.phone?.replace(/\D/g, '') ?? '';
  if (wa) out = out.replace(/(\bNOMOR_WA\s*=\s*)(['"])\2/, (_, head: string) => `${head}'${wa}'`).replace(/(\b(?:KONTAK = \{ wa|whatsapp):\s*)''/, (_, head: string) => `${head}'${wa}'`);
  return dress(out, { name, wa, site, pairs: fill.words.map(([from, to]) => [from, say(to)]) });
}
