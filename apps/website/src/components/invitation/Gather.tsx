import { memo, type ReactNode } from 'react';
import { firstEvent, kindOfModel, type InvitationData, type InvitationModel, type MadeKind } from '@ruang-digital/business';
import type { Photos } from './InvitationView';
import { beads, bookOpen, bookShut, campus, cap, graduates, guilloche, lamps, leafHalf, lid, niche, rays, snacks, star, steam, tassel, thrown, tumpeng, waxSeal } from './gather-art';

export type GatherModel = Extract<InvitationModel, 'toga' | 'lempar' | 'ijazah' | 'pintu' | 'tumpeng' | 'daun' | 'krawang' | 'rehal' | 'tasbih'>;
const Drawing = memo(function Drawing({ html, className }: { html: string; className: string }) { return <div className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />; });
interface Part { data: InvitationData; photos: Photos; names: ReactNode; date: (value: string) => string }
export const GATHER_LABEL: Partial<Record<MadeKind, string>> = { wisuda: 'Undangan syukuran wisuda', syukuran: 'Undangan syukuran', pengajian: 'Undangan pengajian' };
/** The line above the name on the first screen. */
export const gatherLine = (kind: MadeKind, data: InvitationData) => (kind === 'wisuda' ? 'Syukuran wisuda' : kind === 'syukuran' ? data.events[0]?.name || 'Syukuran' : 'Mari hadir di');
const PRESS: Record<GatherModel, string> = { toga: 'Pindahkan talinya', lempar: 'Lempar toganya', ijazah: 'Buka gulungannya', pintu: 'Buka pintunya', tumpeng: 'Buka tudungnya', daun: 'Buka daunnya', krawang: 'Buka undangan', rehal: 'Buka kitabnya', tasbih: 'Buka undangan' };

/** Drawn scenes are the same on the cover and behind it; only the cover still has its lid, its shut book, its caps in the hands. */
const STAGE: Partial<Record<GatherModel, [cover: string, inside: string]>> = {
  lempar: [`<i class="w-surya"></i>${campus}<i class="w-rumput"></i>${graduates}<div class="w-topi-topi">${thrown}</div>`, `<i class="w-surya"></i>${campus}<i class="w-rumput"></i>${graduates}<div class="w-topi-topi">${thrown}</div>`],
  tumpeng: [`<i class="t-sorot"></i><i class="t-meja"></i>${tumpeng}${steam}${lid}`, `<i class="t-sorot"></i><i class="t-meja"></i>${tumpeng}${steam}`],
  rehal: [`${niche}${rays}${lamps}${bookShut}${bookOpen}`, `${niche}${rays}${lamps}${bookOpen}`],
};
const leaf = [leafHalf('f-kiri', '#2f7d3b', '#1f5e2b'), leafHalf('f-kanan', '#358a42', '#1f5e2b')];

export function GatherCover({ model, data, photos, names, date, guest, onOpen }: Part & { model: GatherModel; guest: string; onOpen: () => void }) {
  const first = firstEvent(data);
  const words = <>
    <p>{GATHER_LABEL[kindOfModel(model)]}</p>
    {names}
    {first && <p>{date(first.date)}</p>}
    {guest && <p className="inv-guest">Kepada Yth.<strong>{guest}</strong></p>}
  </>;
  const button = <button type="button" onClick={onOpen}>{PRESS[model]}</button>;
  if (model === 'toga') return <><i className="w-alas" aria-hidden="true" /><div className="w-cap"><i className="w-papan" aria-hidden="true" /><div className="inv-words">{words}{button}</div><Drawing className="w-ayun" html={tassel} /></div></>;
  if (model === 'ijazah') return (
    <>
      <div className="z-layar is-atas"><div className="inv-words">{words}</div><i className="z-gulung" aria-hidden="true" /></div>
      <div className="z-layar is-bawah"><i className="z-gulung" aria-hidden="true" /><div className="inv-words">{button}</div></div>
      <div className="z-pita" aria-hidden="true"><i /><Drawing className="" html={waxSeal} /></div>
    </>
  );
  if (model === 'pintu') return (
    <>
      <div className="o-dunia" aria-hidden="true"><i className="o-samping is-kiri" /><i className="o-samping is-kanan" /><div className="o-muka"><div className="o-lubang"><i className="o-daun is-kiri" /><i className="o-daun is-kanan" /></div><img src="/contoh/undangan/pintu-dinding.webp" alt="" decoding="async" /></div></div>
      <i className="o-silau" aria-hidden="true" />
      <div className="inv-words"><div className="o-papan">{words}</div>{button}</div>
    </>
  );
  if (model === 'daun') return <><div className="f-bungkus" aria-hidden="true"><Drawing className="f-lipat is-kiri" html={leaf[0]!} /><Drawing className="f-lipat is-kanan" html={leaf[1]!} /></div><div className="inv-words"><div className="f-kertas"><i className="f-lidi" aria-hidden="true" />{words}{button}</div></div></>;
  if (model === 'krawang') return <><div className="q-kisi" aria-hidden="true">{photos.pair && <img src={photos.pair} alt="" decoding="async" />}<i className="is-belakang is-kiri" /><i className="is-belakang is-kanan" /><i className="is-depan is-kiri" /><i className="is-depan is-kanan" /></div><div className="inv-words"><div className="q-papan">{words}{button}</div></div></>;
  if (model === 'tasbih') return <><i className="d-alas" aria-hidden="true" /><Drawing className="d-lingkar" html={beads} /><div className="inv-words">{words}{button}</div></>;
  return <><Drawing className="g-panggung" html={STAGE[model]![0]} /><div className="inv-words">{words}{button}</div></>;
}

export function GatherHero({ model, data, photos, names, date }: Part & { model: GatherModel }) {
  const first = firstEvent(data);
  const words = <><p>{gatherLine(kindOfModel(model), data)}</p>{names}{first && <p>{date(first.date)}</p>}</>;
  return (
    <header className="inv-hero">
      {STAGE[model] ? <Drawing className="inv-scene g-panggung" html={STAGE[model]![1]} />
        : model === 'ijazah' ? <div className="inv-scene z-lembar" aria-hidden="true"><Drawing className="z-garis" html={guilloche} /></div>
        : model === 'daun' ? <div className="inv-scene f-tikar" aria-hidden="true"><i className="f-alas" /><Drawing className="f-piring" html={snacks} /></div>
        : model === 'tasbih' ? <><Drawing className="inv-scene d-pola" html={star('#0c5b43', '#d9a441')} /><Drawing className="d-lingkar" html={beads} /></>
        : <div className={`inv-scene${photos.pair ? ' has-photo' : ''}`}><div className="inv-frame">{photos.pair && <img src={photos.pair} alt={data.nick1} decoding="async" />}</div></div>}
      <div className="inv-words">{model === 'pintu' ? <div className="o-papan">{words}</div> : model === 'krawang' ? <div className="q-papan">{words}</div> : words}{model === 'ijazah' && <Drawing className="z-cap" html={waxSeal} />}</div>
    </header>
  );
}

const MARK: Partial<Record<GatherModel, string>> = { toga: `<svg viewBox="-62 -28 124 84">${cap()}</svg>`, lempar: `<svg viewBox="-62 -28 124 84">${cap('#f0573a', '#b93a22', '#1d2f6f')}</svg>`, ijazah: waxSeal, tumpeng, krawang: star('#0b5a57', '#e8c266'), rehal: bookOpen, tasbih: star('#0c5b43', '#d9a441') };
/** Who has finished, who invites, or who speaks and about what. */
export function GatherPerson({ mark, model, data, photos, marked }: Omit<Part, 'names' | 'date'> & { mark?: ReactNode; model: InvitationModel; marked: boolean }) {
  const kind = kindOfModel(model);
  const memories = marked ? [] : ([photos.one, photos.two].filter(Boolean) as string[]);
  const name = data.full1 || (kind === 'pengajian' ? '' : data.nick1);
  if (!name && !data.parents1 && !memories.length) return null;
  const drawn = MARK[model as GatherModel];
  return (
    <section className="inv-couple is-sendiri">
      <div data-in>
        {mark ?? (drawn && <Drawing className="g-tanda" html={drawn} />)}
        {kind !== 'wisuda' && name && <p className="g-kecil">{kind === 'pengajian' ? 'Bersama' : 'Yang mengundang'}</p>}
        {name && <h2>{name}</h2>}
        {data.parents1 && <p>{data.parents1}</p>}
      </div>
      {memories.length > 0 && <div className="inv-kenangan" data-in>{memories.map((image) => <img key={image} src={image} alt={`Kenangan ${data.nick1}`} loading="lazy" decoding="async" />)}</div>}
    </section>
  );
}
