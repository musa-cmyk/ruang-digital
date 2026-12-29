import { memo, useMemo, type CSSProperties, type ReactNode } from 'react';
import { firstEvent, hours, type InvitationData } from '@ruang-digital/business';
import type { Photos } from './InvitationView';
import { angkaWall, balloons, bunting, cake, friends, partyFace, stamp, tablecloth, waiting } from './party-art';

export type PartyModel = 'angka' | 'lilin' | 'karcis';
const Drawing = memo(function Drawing({ html, className }: { html: string; className: string }) { return <div className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />; });
interface Part { data: InvitationData; photos: Photos; names: ReactNode; date: (value: string) => string }

/** The closed invitation. Each design has its own way in: through a digit, by blowing out candles, by tearing a ticket. */
export function PartyCover({ model, data, photos, names, date, guest, onOpen }: Part & { model: PartyModel; guest: string; onOpen: () => void }) {
  const wall = useMemo(() => angkaWall(data.age || data.nick1.slice(0, 1)), [data.age, data.nick1]);
  const cakeArt = useMemo(() => cake(data.age), [data.age]);
  const first = firstEvent(data);
  const forGuest = guest && <p className="inv-guest">Untuk<strong>{guest}</strong></p>;
  if (model === 'karcis') return (
    <div className="k-karcis">
      <div className="k-atas inv-words"><p>Undangan ulang tahun</p>{names}<Drawing className="k-lencana" html={stamp(data.age)} />{first && <p>{date(first.date)}</p>}{forGuest}</div>
      <button type="button" className="k-sobek" onClick={onOpen}><span>Sobek untuk buka</span></button>
    </div>
  );
  return (
    <>
      {model === 'angka' ? <div className="inv-art" aria-hidden="true"><div className="a-foto">{photos.pair && <img src={photos.pair} alt="" decoding="async" />}</div><div className="a-dinding" style={{ transformOrigin: wall.origin }} dangerouslySetInnerHTML={{ __html: wall.html }} /></div>
        : <div className="inv-art" aria-hidden="true"><Drawing className="l-gelap" html={waiting + cakeArt} /></div>}
      <div className="inv-words"><p>Undangan ulang tahun</p>{names}{first && <p>{date(first.date)}</p>}{forGuest}<button type="button" onClick={onOpen}>{model === 'lilin' ? 'Tiup lilinnya' : 'Buka undangan'}</button></div>
    </>
  );
}

/** The first screen after opening. */
export function PartyHero({ model, data, photos, names, date }: Part & { model: PartyModel }) {
  const first = firstEvent(data);
  const scene = useMemo(() => balloons + bunting + friends + tablecloth + cake(data.age), [data.age]);
  return (
    <header className="inv-hero">
      {model === 'angka' ? <div className={`inv-scene${photos.pair ? ' has-photo' : ''}`}><div className="inv-frame a-foto">{photos.pair && <img src={photos.pair} alt={data.nick1} decoding="async" />}</div></div>
        : model === 'lilin' ? <Drawing className="inv-scene" html={scene} /> : <div className="inv-scene k-sinar" aria-hidden="true" />}
      <div className="inv-words"><p>{`Yuk, rayakan ulang tahun ke-${data.age || '...'}`}</p>{names}{first && <p>{date(first.date)}</p>}</div>
      {model === 'karcis' && <><Drawing className="k-lencana" html={stamp(data.age)} />{first && <dl className="k-kaki"><div><dt>Jam</dt><dd>{hours({ start: first.start, end: '' }, data.zone).replace(' sampai selesai', '')}</dd></div><div><dt>Tempat</dt><dd>{first.place}</dd></div></dl>}</>}
    </header>
  );
}

/** Who has the birthday, with up to two photos to remember. */
export function PartyPerson({ model, data, photos, marked }: Omit<Part, 'names' | 'date'> & { model: PartyModel; marked: boolean }) {
  const face = useMemo(() => partyFace(data.age), [data.age]);
  const memories = marked ? [] : ([photos.one, photos.two].filter(Boolean) as string[]);
  return (
    <section className="inv-couple is-sendiri">
      <div data-in>
        {model === 'lilin' ? <Drawing className="inv-face l-potret" html={face} /> : model === 'angka' && <p className="a-besar" aria-hidden="true" style={{ '--digit': Math.max(1, data.age.length), ...(photos.pair ? { backgroundImage: `url("${photos.pair}")` } : {}) } as CSSProperties}>{data.age}</p>}
        <h2>{data.full1 || data.nick1}</h2>
        <p>{`Genap ${data.age || '...'} tahun`}</p>
        {data.parents1 && <p>{data.parents1}</p>}
      </div>
      {memories.length > 0 && <div className="inv-kenangan" data-in>{memories.map((photo) => <img key={photo} src={photo} alt={`Kenangan ${data.nick1}`} loading="lazy" decoding="async" />)}</div>}
    </section>
  );
}
