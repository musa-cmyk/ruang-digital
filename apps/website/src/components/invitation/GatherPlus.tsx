import type { CSSProperties, ReactNode } from 'react';
import { firstEvent, kindOfModel, type InvitationData, type InvitationModel } from '@ruang-digital/business';
import type { Photos } from './InvitationView';
import { GATHER_LABEL, gatherLine } from './Gather';
import { cap, star, waxSeal } from './gather-art';

export const PLUS = ['album', 'tangga', 'rakbuku', 'kebun', 'rumah', 'rantang', 'kubah', 'menara', 'samsa'] as const satisfies readonly InvitationModel[];
export type PlusModel = (typeof PLUS)[number];
export const isPlus = (model: InvitationModel): model is PlusModel => (PLUS as readonly string[]).includes(model);
interface Part { data: InvitationData; photos: Photos; names: ReactNode; date: (value: string) => string }
const PRESS: Record<PlusModel, string> = { album: 'Buka albumnya', tangga: 'Naik ke atas', rakbuku: 'Dorong raknya', kebun: 'Sibak daunnya', rumah: 'Buka kartunya', rantang: 'Buka rantangnya', kubah: 'Buka kubahnya', menara: 'Nyalakan lampunya', samsa: 'Putar kuncinya' };

const range = (count: number) => Array.from({ length: count }, (_, index) => index);
const at = (vars: Record<string, string | number>) => vars as CSSProperties;
/** One sheet of cut paper. */
const Sheet = ({ name, className }: { name: string; className: string }) => <img className={className} src={`/contoh/undangan/kertas/${name}.webp`} alt="" decoding="async" draggable={false} />;
const Art = ({ html, className }: { html: string; className: string }) => <div className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;

const SPINES = ['#c8452f', '#1f6f78', '#e3a02c', '#2f4b8c', '#7b3f73', '#3f8456', '#d96a4a', '#f1e3c4'];
/** Shelves full of books. The sizes follow from the index, so the server and the browser draw the same. */
const shelves = (seed: number) => `<svg viewBox="0 0 300 800" preserveAspectRatio="xMidYMid slice"><path d="M0 0h300v800H0z" fill="#3b2114"/>${range(5).map((row) => { let x = 10, books = ''; const floor = 150 + row * 160; for (let i = 0; x < 284; i += 1) { const k = (i * 7 + row * 5 + seed) % 11, w = Math.min(15 + ((k * 5) % 14), 290 - x), h = 92 + ((k * 13) % 38), c = SPINES[(i * 3 + row + seed) % 8]!; books += k === 6 && x < 240 ? `<g transform="translate(${x} ${floor})"><path d="M4 0h30l5-28H-1z" fill="#d96a4a"/><path d="M19-28c-16-14-20-32-14-44 10 8 14 20 14 30 0-18 4-34 16-42 4 18-2 40-16 56z" fill="#4f9a56"/></g>` : `<path d="M${x} ${floor}v-${h}h${w - 2}v${h}z" fill="${c}"/><path d="M${x} ${floor - h + 12}h${w - 2}v5h-${w - 2}zM${x} ${floor - 18}h${w - 2}v4h-${w - 2}z" fill="#fff" fill-opacity=".4"/><path d="M${x + w - 5} ${floor}v-${h}h3v${h}z" fill="#000" fill-opacity=".18"/>`; x += k === 6 && x < 240 ? 42 : w; } return `${books}<path d="M0 ${floor}h300v14H0z" fill="#8a5a36"/><path d="M0 ${floor + 11}h300v7H0z" fill="#1f0f08" fill-opacity=".55"/>`; }).join('')}</svg>`;
/** The name on the backs of books that stand side by side. */
function Spines({ name }: { name: string }) {
  const rows = name.split(/\s+/).filter(Boolean).flatMap((word) => { const letters = [...word], parts = Math.ceil(letters.length / 8), size = Math.ceil(letters.length / parts); return range(parts).map((index) => letters.slice(index * size, (index + 1) * size)); }).slice(0, 4);
  return <h1 className="x-nama" style={at({ '--n': Math.max(4, ...rows.map((row) => row.length)), '--rows': rows.length })}><em className="sr-only">{name}</em>{rows.map((row, r) => <span key={r} aria-hidden="true">{row.map((letter, i) => <b key={i} style={at({ '--k': i, '--c': SPINES[(i * 3 + r) % 7]!, '--h': [1, 0.88, 0.95, 0.82, 0.98, 0.9][(i * 5 + r) % 6]! })}>{letter}</b>)}</span>)}</h1>;
}
const LEAVES = ['monstera', 'palem', 'pisang', 'monstera', 'palem', 'pisang', 'monstera', 'pisang'];
const House = () => <><i className="i-langit" /><Sheet name="ladang-surya" className="i-surya" /><Sheet name="ladang-awan" className="i-awan" /><Sheet name="ladang-awan" className="i-awan is-dua" /><i className="i-bukit is-jauh" /><i className="i-bukit" /><Sheet name="rumah-mangga" className="i-mangga" /><Sheet name="rumah-rumah" className="i-rumah" /><Sheet name="rumah-mangga" className="i-mangga is-dua" /><i className="i-pagar" /></>;
const Night = () => <><i className="n-bintang" /><Sheet name="menara-sabit" className="n-sabit" /><i className="n-bukit is-jauh" /><i className="n-bukit" /><i className="n-pendar" /><Sheet name="menara-masjid" className="n-masjid" /><Sheet name="menara-lampu" className="n-masjid n-lampu" /><i className="n-depan" /><i className="n-senja" /></>;
const Stairs = () => <><i className="v-langit" /><Sheet name="ladang-surya" className="v-surya" /><Sheet name="ladang-awan" className="v-awan" /><Sheet name="ladang-awan" className="v-awan is-dua" /><div className="v-menara"><Sheet name="tangga-wisudawan" className="v-orang" /><Sheet name="tangga-buku" className="v-buku" /><Sheet name="tangga-buku" className="v-buku is-dua" /></div></>;
const Rings = () => <>{range(3).map((i) => <Sheet key={i} name={`samsa-${i + 1}`} className={`j-cincin is-${i + 1}`} />)}</>;
const seal = star('#b23a2e', '#f2cb72');

export function PlusCover({ model, data, photos, names, date, guest, onOpen }: Part & { model: PlusModel; guest: string; onOpen: () => void }) {
  const first = firstEvent(data);
  const words = <>
    <p>{GATHER_LABEL[kindOfModel(model)]}</p>
    {names}
    {first && <p>{date(first.date)}</p>}
    {guest && <p className="inv-guest">Kepada Yth.<strong>{guest}</strong></p>}
  </>;
  const button = <button type="button" onClick={onOpen}>{PRESS[model]}</button>;
  const picture = photos.pair && <img src={photos.pair} alt="" decoding="async" />;
  if (model === 'album') return <><i className="y-meja" aria-hidden="true" /><div className="y-buku"><div className="y-halaman" aria-hidden="true"><div>{picture}</div></div><div className="y-sampul"><i aria-hidden="true" /><Art className="y-lambang" html={`<svg viewBox="-62 -28 124 84">${cap('#e9b84f', '#b9862b', '#f7e3b4')}</svg>`} />{words}{button}</div></div></>;
  if (model === 'rakbuku') return <><div className="x-rak is-kiri" aria-hidden="true" dangerouslySetInnerHTML={{ __html: shelves(1) }} /><div className="x-rak is-kanan" aria-hidden="true" dangerouslySetInnerHTML={{ __html: shelves(4) }} /><div className="inv-words"><div className="x-label">{words}{button}</div></div></>;
  if (model === 'kebun') return <><i className="m-gelap" aria-hidden="true" /><div className="m-daun-daun" aria-hidden="true">{LEAVES.map((name, i) => <i key={i} style={at({ '--k': i })}><Sheet name={`kebun-${name}`} className="" /></i>)}</div><div className="inv-words"><div className="m-label">{words}{button}</div></div></>;
  if (model === 'rumah') return <><i className="i-alas" aria-hidden="true" /><div className="i-kartu"><div className="inv-words">{words}{button}</div></div></>;
  if (model === 'rantang') return <><i className="e-alas" aria-hidden="true" /><div className="inv-words">{words}<div className="e-rantang" aria-hidden="true"><i className="e-gagang" /><i className="e-tutup" />{range(3).map((i) => <i key={i} className="e-susun" style={at({ '--k': i })} />)}</div>{button}</div></>;
  if (model === 'kubah') return <><i className="c-alas" aria-hidden="true" /><div className="c-kelopak" aria-hidden="true">{range(12).map((i) => <i key={i} style={at({ '--k': i })}><Sheet name="kubah-kelopak" className="" /></i>)}</div><div className="inv-words"><div className="c-pusat">{words}{button}</div></div></>;
  if (model === 'samsa') return <>{['atas', 'kanan', 'bawah', 'kiri'].map((side) => <i key={side} className={`j-pintu is-${side}`} aria-hidden="true" />)}<div className="inv-words"><Art className="j-kunci" html={seal} /><div className="j-pusat">{words}{button}</div></div></>;
  return <><div className="g-panggung" aria-hidden="true">{model === 'tangga' ? <Stairs /> : <Night />}</div><div className="inv-words">{model === 'tangga' ? <div className="v-kartu">{words}{button}</div> : <>{words}{button}</>}</div></>;
}

export function PlusHero({ model, data, photos, names, date }: Part & { model: PlusModel }) {
  const first = firstEvent(data);
  const top = <p>{gatherLine(kindOfModel(model), data)}</p>, day = first && <p>{date(first.date)}</p>;
  const frame = <div className="inv-frame">{photos.pair && <img src={photos.pair} alt={data.nick1} decoding="async" />}</div>;
  return (
    <header className="inv-hero">
      {model === 'album' ? <div className="inv-scene y-lembar"><i className="y-selotip" aria-hidden="true" />{frame}<Art className="y-tempel" html={`<svg viewBox="-62 -28 124 84">${cap('#7b1e2b', '#561420', '#e9b84f')}</svg>`} /><Art className="y-tempel is-dua" html={waxSeal} /></div>
        : model === 'kebun' ? <><div className="inv-scene">{frame}</div><div className="m-sudut" aria-hidden="true"><Sheet name="kebun-pisang" className="is-1" /><Sheet name="kebun-monstera" className="is-2" /><Sheet name="kebun-palem" className="is-3" /><Sheet name="kebun-sepatu" className="is-4" /><Sheet name="kebun-sepatu" className="is-5" /></div></>
        : model === 'kubah' ? <div className="inv-scene">{frame}</div>
        : <div className={`inv-scene g-panggung is-${model}-dalam`} aria-hidden="true">{model === 'tangga' ? <Stairs /> : model === 'rumah' ? <House /> : model === 'menara' ? <Night /> : model === 'samsa' ? <Rings /> : model === 'rantang' ? <i className="e-taplak" /> : <><i className="x-dinding" /><i className="x-lampu" /><Art className="x-bawah" html={shelves(7)} /></>}</div>}
      <div className="inv-words">
        {model === 'rakbuku' ? <>{top}<Spines name={data.nick1} />{day}</> : model === 'kubah' ? <div className="c-papan">{top}{names}{day}</div> : model === 'samsa' ? <div className="j-cakram">{top}{names}{day}</div> : <>{top}{names}{day}</>}
      </div>
    </header>
  );
}

const small = (name: string) => <Sheet name={name} className="g-kertas" />;
/** The little picture above the name of the person. */
export const plusMark = (model: PlusModel): ReactNode => ({ album: <Art className="g-tanda" html={waxSeal} />, tangga: small('tangga-wisudawan'), rakbuku: <Art className="g-tanda" html={`<svg viewBox="-62 -28 124 84">${cap('#1f6f78', '#16525a', '#e3a02c')}</svg>`} />, kebun: small('kebun-sepatu'), rumah: small('rumah-rumah'), rantang: null, kubah: <Art className="g-tanda" html={star('#a63c22', '#e9b84f')} />, menara: small('menara-sabit'), samsa: <Art className="g-tanda" html={star('#0e4f6e', '#e9b84f')} /> })[model];
