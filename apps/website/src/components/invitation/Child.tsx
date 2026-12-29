import { memo, type CSSProperties, type ReactNode } from 'react';
import { firstEvent, type InvitationData, type InvitationModel } from '@ruang-digital/business';
import type { Photos } from './InvitationView';
import { boy, clouds, drum, flags, flock, hangingLamb, hangingStars, mallet, medal, moonBaby, rider, sheets, village } from './child-art';

type ChildModel = Extract<InvitationModel, 'selimut' | 'bulan' | 'gantung' | 'ubin' | 'arakan' | 'sarung'>;
const Drawing = memo(function Drawing({ html, className }: { html: string; className: string }) { return <div className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />; });
interface Part { data: InvitationData; photos: Photos; names: ReactNode; date: (value: string) => string }
const LABEL = { selimut: 'Undangan aqiqah', bulan: 'Undangan aqiqah', gantung: 'Undangan aqiqah', ubin: 'Undangan khitanan', arakan: 'Undangan khitanan', sarung: 'Undangan khitanan' };
const PRESS = { selimut: 'Buka selimutnya', bulan: 'Intip bayinya', gantung: 'Tarik talinya', ubin: 'Buka undangan', arakan: 'Pukul bedugnya', sarung: 'Buka kainnya' };

const CARDS = ['#e4563a', '#2f8f83', '#f0a92b', '#33497f', '#e77f97'];

/** The name as cards on strings, like the toy above a cot. A long word goes on in the next row. */
function Mobile({ name, tag: Tag, shown }: { name: string; tag: 'h1' | 'p'; shown: boolean }) {
  const rows = name.split(/\s+/).filter(Boolean).flatMap((word) => { const letters = [...word], parts = Math.ceil(letters.length / 5), size = Math.ceil(letters.length / parts); return Array.from({ length: parts }, (_, index) => letters.slice(index * size, (index + 1) * size)); }).slice(0, 6);
  const widest = Math.max(3, ...rows.map((row) => row.length));
  let count = 0;
  return (
    <Tag className={`g-nama${shown ? ' is-shown' : ''}`} style={{ '--n': widest, '--rows': rows.length, '--part': rows.length < 3 ? 0.37 : 0.55 } as CSSProperties}>
      <em className="sr-only">{name}</em>
      {rows.length < 3 && <span className="g-domba" aria-hidden="true" dangerouslySetInnerHTML={{ __html: hangingLamb }} />}
      {rows.map((row, at) => <span key={at} aria-hidden="true" style={{ zIndex: 9 - at }}>{row.map((letter, index) => { const k = count++; return <i key={index} style={{ '--k': k, '--c': CARDS[k % CARDS.length], '--drop': [0.2, 0.85, 0.45, 1, 0.1, 0.7][(k * 5 + at) % 6] } as CSSProperties}><u><b>{letter}</b><s /></u></i>; })}</span>)}
    </Tag>
  );
}

export function ChildCover({ model, data, photos, names, date, guest, onOpen }: Part & { model: ChildModel; guest: string; onOpen: () => void }) {
  const first = firstEvent(data);
  const words = <>
    <p>{LABEL[model]}</p>
    {model !== 'gantung' && names}
    {first && <p>{date(first.date)}</p>}
    {guest && <p className="inv-guest">Kepada Yth.<strong>{guest}</strong></p>}
  </>;
  const button = <button type="button" onClick={onOpen}>{PRESS[model]}</button>;
  if (model === 'sarung') return <><i className="s-kain is-kiri" aria-hidden="true" /><i className="s-kain is-kanan" aria-hidden="true" /><div className="inv-words"><div className="s-label"><Drawing className="s-medali" html={medal} /><p className="s-merek">Cap Anak Saleh</p>{words}{button}</div></div></>;
  const behind = <div className="m-balik" aria-hidden="true">{photos.pair && <img src={photos.pair} alt="" decoding="async" />}</div>;
  return (
    <>
      {model === 'selimut' ? <>{behind}<div className="m-selimut" aria-hidden="true" /></>
        : model === 'bulan' ? <><Drawing className="m-balik b-malam" html={hangingStars + moonBaby + clouds} /><Drawing className="inv-art" html={sheets} /></>
        : model === 'gantung' ? <Mobile name={data.nick1} tag="p" shown={false} />
        : model === 'ubin' ? <>{behind}<div className="u-dinding" aria-hidden="true">{Array.from({ length: 77 }, (_, index) => <i key={index} style={{ '--k': index } as CSSProperties} />)}</div></>
        : <><Drawing className="r-bedug" html={drum} /><Drawing className="r-pemukul" html={mallet} /></>}
      <div className="inv-words">{words}{button}</div>
    </>
  );
}

export function ChildHero({ model, data, photos, names, date }: Part & { model: ChildModel }) {
  const first = firstEvent(data);
  const photo = <div className="inv-frame m-foto">{photos.pair && <img src={photos.pair} alt={data.nick1} decoding="async" />}</div>;
  return (
    <header className="inv-hero">
      {model === 'selimut' ? <><div className="inv-scene">{photo}</div><div className="m-selimut is-turun" aria-hidden="true" /></>
        : model === 'ubin' ? <><div className="inv-scene">{photo}</div><i className="u-lis" aria-hidden="true" /></>
        : model === 'bulan' ? <Drawing className="inv-scene" html={hangingStars + moonBaby + clouds + flock} />
        : model === 'arakan' ? <Drawing className="inv-scene" html={`<i class="r-surya"></i>${village}<i class="r-jalan"></i>${rider}${flags}`} />
        : model === 'sarung' ? <div className="inv-scene" aria-hidden="true"><i className="s-tenun is-atas" /><i className="s-tenun is-bawah" /></div>
        : null}
      {model === 'gantung' && <Mobile name={data.nick1} tag="h1" shown />}
      {model === 'sarung' && <Drawing className="s-medali" html={medal} />}
      <div className="inv-words"><p>{model === 'selimut' || model === 'bulan' || model === 'gantung' ? `Tasyakuran aqiqah${model === 'gantung' ? ` ${data.nick1}` : ''}` : 'Tasyakuran khitanan'}</p>{model !== 'gantung' && names}{first && <p>{date(first.date)}</p>}</div>
    </header>
  );
}

export function ChildPerson({ model, data, photos, marked, date }: Omit<Part, 'names'> & { model: ChildModel; marked: boolean }) {
  const memories = marked ? [] : ([photos.one, photos.two].filter(Boolean) as string[]);
  return (
    <section className="inv-couple is-sendiri">
      <div data-in>
        {model === 'bulan' ? <Drawing className="inv-face b-potret" html={moonBaby} /> : model === 'arakan' ? <Drawing className="inv-face r-potret" html={boy} /> : model === 'ubin' ? <i className="u-bintang" aria-hidden="true" /> : model === 'sarung' ? <Drawing className="s-medali" html={medal} /> : null}
        <h2>{data.full1 || data.nick1}</h2>
        {data.born && <p>{`Lahir ${date(data.born)}`}</p>}
        {data.parents1 && <p>{data.parents1}</p>}
      </div>
      {memories.length > 0 && <div className="inv-kenangan" data-in>{memories.map((image) => <img key={image} src={image} alt={`Kenangan ${data.nick1}`} loading="lazy" decoding="async" />)}</div>}
    </section>
  );
}
