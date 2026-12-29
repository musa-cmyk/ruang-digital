'use client';

import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { calendarLink, firstEvent, guestFrom, honored, hours, invitationTitle, kindOfModel, longDate, mapLink, modelOf, rsvpLink, startsAt, type InvitationData, type InvitationModel, type PhotoPlace } from '@ruang-digital/business';
import { whatsappLink } from '@/lib/site';
import { PartyCover, PartyHero, PartyPerson, type PartyModel } from './Birthday';
import { ChildCover, ChildHero, ChildPerson } from './Child';
import { GatherCover, GatherHero, GatherPerson, type GatherModel } from './Gather';
import { isPlus, PlusCover, PlusHero, plusMark } from './GatherPlus';
import { FoldedCover, WindowCover } from './FreeCovers';
import { facelessPortrait } from './faceless';
import { payungMedali, payungScene } from './free';
import { isPaper, PaperCover, PaperFace, PaperScene } from './PaperScenes';
import { venueArt } from './scenes';
import './invitation.css';
import './free.css';
import './birthday.css';
import './child.css';
import './paper.css';
import './gather.css';
import './gather-plus.css';

const format = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
const shortDate = (date: string) => format(date, { day: 'numeric', month: 'long', year: 'numeric' });
/** What drifts through the air. The numbers follow from the index, so the server and the browser draw the same. */
const FALLING: Record<InvitationModel, number> = { jendela: 7, payung: 7, benang: 0, mawar: 16, ladang: 14, joglo: 14, lampion: 12, kawung: 18, angka: 12, lilin: 14, karcis: 14, selimut: 0, bulan: 0, gantung: 9, ubin: 0, arakan: 12, sarung: 10, toga: 8, lempar: 0, ijazah: 0, album: 0, tangga: 8, rakbuku: 0, pintu: 7, tumpeng: 0, daun: 0, kebun: 7, rumah: 7, rantang: 0, krawang: 0, rehal: 0, tasbih: 0, kubah: 0, menara: 0, samsa: 0 };
export type Photos = Partial<Record<PhotoPlace, string>>;

const Drawing = memo(function Drawing({ html, className }: { html: string; className: string }) { return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />; });

/** Letters come in one by one; a screen reader still hears the whole name. */
function Name({ children, from }: { children: string; from: number }) {
  return <span className="inv-name"><em className="sr-only">{children}</em>{children.split(' ').map((word, at, words) => { const start = from + words.slice(0, at).join(' ').length; return <span key={at} aria-hidden="true">{[...word].map((letter, index) => <b key={index} style={{ '--i': start + index } as CSSProperties}>{letter}</b>)}</span>; })}</span>;
}

/** How wide a word is in a heavy letter, so that a name fits its line: an m counts more than an i. */
const wide = (word: string) => [...word].reduce((sum, letter) => sum + (/[mwMW@]/.test(letter) ? 1.5 : /[iljtfr1.,'’-]/.test(letter) ? 0.62 : /[A-Z]/.test(letter) ? 1.15 : 1), 0);

/** The invitation itself: the same component on the real page and in the small phone beside the form. */
export function InvitationView({ data, model, marked, photos = {}, preview = false, play = false }: { data: InvitationData; model: InvitationModel; marked: boolean; photos?: Photos; preview?: boolean; /** Opens by itself, for a picture that moves. */ play?: boolean }) {
  const [open, setOpen] = useState(false);
  const [covered, setCovered] = useState(true);
  const [calm, setCalm] = useState(false);
  const [fallen, setFallen] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const [guest, setGuest] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const first = firstEvent(data);
  const { style } = modelOf(model);
  const kind = kindOfModel(model);
  const party = kind === 'ulang-tahun' ? (model as PartyModel) : null;
  const child = kind === 'aqiqah' || kind === 'khitanan' ? (model as Parameters<typeof ChildCover>[0]['model']) : null;
  const temu = kind === 'wisuda' || kind === 'syukuran' || kind === 'pengajian';
  const plus = isPlus(model) ? model : null;
  const gather = temu && !plus ? (model as GatherModel) : null;
  const solo = party ?? child ?? gather ?? plus;
  const couple = honored(data);
  const paper = isPaper(model) ? model : null;
  const stage = useMemo(() => (model === 'payung' ? payungScene(data.look) : ''), [model, data.look]);

  // The name of the guest sits after the # sign, so it stays in the browser.
  useEffect(() => {
    if (preview || marked) return;
    const read = () => setGuest(guestFrom(window.location.hash));
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [preview, marked]);
  useEffect(() => { timers.current.forEach(clearTimeout); if (preview) { setOpen(false); setCalm(false); setFallen(false); setCovered(true); root.current?.scrollTo(0, 0); } }, [preview, model]);
  // On the real page the page itself scrolls, so it is held still while the cover is closed.
  useEffect(() => {
    if (preview || open) return;
    document.documentElement.classList.add('inv-hold');
    return () => document.documentElement.classList.remove('inv-hold');
  }, [preview, open]);
  // Parts appear when they come into view. A drawing that is out of view stands still.
  useEffect(() => {
    if (!open || !inside.current) return;
    const seen = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-in'); seen.unobserve(entry.target); } }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    const alive = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle('is-away', !entry.isIntersecting)));
    inside.current.querySelectorAll('[data-in]').forEach((part) => seen.observe(part));
    inside.current.querySelectorAll('.inv-hero').forEach((part) => alive.observe(part));
    return () => { seen.disconnect(); alive.disconnect(); };
  }, [open, model, data.events.length]);

  const lift = () => {
    if (!preview) window.scrollTo({ top: 0, behavior: 'instant' });
    root.current?.scrollTo(0, 0);
    setOpen(true);
    if (!play) inside.current?.focus({ preventScroll: true });
    timers.current = [setTimeout(() => setCovered(false), paper ? 3000 : 2200)];
    // Everything that sways comes to rest, so an open invitation asks almost nothing of the phone.
    timers.current.push(setTimeout(() => setCalm(true), 10_000), setTimeout(() => setFallen(true), 18_000));
  };
  useEffect(() => {
    if (!play) return;
    const timer = setTimeout(lift, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each design
  }, [play, model]);
  /** In Benang a ribbon with a ring on it is the "and" between the names. */
  const names = (Tag: 'h1' | 'p') => solo ? <Tag className="inv-names"><Name from={0}>{data.nick1}</Name></Tag> : <Tag className="inv-names"><Name from={0}>{data.nick1}</Name>{model === 'benang' ? <i><em className="sr-only">&amp;</em><span className="b-pita" aria-hidden="true"><img src="/contoh/undangan/benang-pita.webp" alt="" /></span></i> : <i>&amp;</i>}<Name from={data.nick1.length + 1}>{data.nick2}</Name></Tag>;
  const guestName = guest || (preview && !marked ? 'Nama tamu' : '');
  const lines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean);
  const person = (place: 'one' | 'two', name: string, parents: string) => (
    <div data-in={place === 'one' ? 'kiri' : 'kanan'}>
      {paper && style === 'kartun' ? <PaperFace who={place} model={paper} look={data.look} /> : style === 'kartun' ? <Drawing className="inv-face" html={facelessPortrait(place, data.look)} /> : !marked && photos[place] ? <img className="inv-photo" src={photos[place]} alt={name} loading="lazy" decoding="async" /> : !marked && style === 'polos' ? <span className="inv-letter" aria-hidden="true">{name.slice(0, 1)}</span> : null}
      <h2>{name}</h2>{parents && <p>{parents}</p>}
    </div>
  );

  return (
    <div ref={root} className={`inv is-${model} is-${style} ${marked ? 'is-ringan' : 'is-kaya'}${open ? ' is-open' : ''}${calm ? ' is-tenang' : ''}${preview ? ' is-preview' : ''}${child ? ' is-anak' : ''}${temu ? ' is-temu' : ''}${paper ? ' is-kertas' : ''}${solo && /\s/.test(data.nick1.trim()) && wide(data.nick1) > 8 ? ' is-dua' : ''}${!solo && data.nick1.length + data.nick2.length > 17 ? ' is-panjang' : ''}`} translate="no" style={{ '--long': solo ? Math.max(3.2, ...data.nick1.split(' ').map(wide)).toFixed(2) : Math.max(data.nick1.length, data.nick2.length, 4), '--both': data.nick1.length + data.nick2.length + 3 } as CSSProperties}>
      {covered && (
        <div className="inv-cover" inert={open}>
          {party ? <PartyCover model={party} data={data} photos={photos} names={names('p')} date={shortDate} guest={guestName} onOpen={lift} /> : plus ? <PlusCover model={plus} data={data} photos={photos} names={names('p')} date={shortDate} guest={guestName} onOpen={lift} /> : gather ? <GatherCover model={gather} data={data} photos={photos} names={names('p')} date={shortDate} guest={guestName} onOpen={lift} /> : child ? <ChildCover model={child} data={data} photos={photos} names={names('p')} date={shortDate} guest={guestName} onOpen={lift} /> : paper ? <PaperCover model={paper} data={data} names={names('p')} date={shortDate} guest={guestName} onOpen={lift} /> : <>
          {model === 'jendela' ? <WindowCover photo={photos.pair} /> : model === 'benang' ? <FoldedCover /> : <Drawing className="inv-art" html={payungMedali} />}
          <div className="inv-words">
            <p>Undangan pernikahan</p>
            {names('p')}
            {first && <p>{shortDate(first.date)}</p>}
            {guestName && <p className="inv-guest">Kepada Yth.<strong>{guestName}</strong></p>}
            <button type="button" onClick={lift}>Buka undangan</button>
          </div>
          </>}
        </div>
      )}
      {open && !fallen && FALLING[model] > 0 && <div className="inv-fall" aria-hidden="true">{Array.from({ length: Math.min(marked ? 6 : 8, FALLING[model]) }, (_, i) => <i key={i} style={{ '--x': (i * 37 + 11) % 100, '--s': 0.6 + ((i * 7) % 10) / 12, '--t': `${9 + ((i * 5) % 9)}s`, '--d': `${-((i * 31) % 18)}s`, '--g': ((i * 13) % 7) - 3 } as CSSProperties} />)}</div>}

      <div className="inv-inside" ref={inside} tabIndex={-1} inert={!open}>
        {party ? <PartyHero model={party} data={data} photos={photos} names={names('h1')} date={longDate} /> : plus ? <PlusHero model={plus} data={data} photos={photos} names={names('h1')} date={longDate} /> : gather ? <GatherHero model={gather} data={data} photos={photos} names={names('h1')} date={longDate} /> : child ? <ChildHero model={child} data={data} photos={photos} names={names('h1')} date={longDate} /> : <header className="inv-hero">
          {paper ? <PaperScene model={paper} data={data} photo={photos.pair} couple={couple} /> : style === 'foto' ? <div className={`inv-scene${photos.pair ? ' has-photo' : ''}`}><div className="inv-frame">{photos.pair && <img src={photos.pair} alt={couple} decoding="async" />}</div>{model === 'jendela' && <div className="rambat" aria-hidden="true"><img src="/contoh/undangan/jendela-bugenvil.webp" alt="" /></div>}</div>
            : model === 'benang' ? null : style === 'kartun' ? <Drawing className="inv-scene" html={stage} />
              : null}
          <div className="inv-words"><p>Kami akan menikah</p>{names('h1')}{first && <p>{longDate(first.date)}</p>}</div>
        </header>}

        <div className="inv-rest">
          {data.opening && <section className="inv-greet"><p data-in>{data.opening}</p></section>}
          {party ? <PartyPerson model={party} data={data} photos={photos} marked={marked} /> : temu ? <GatherPerson mark={plus ? plusMark(plus) : undefined} model={model} data={data} photos={photos} marked={marked} /> : child ? <ChildPerson model={child} data={data} photos={photos} marked={marked} date={longDate} /> : <section className="inv-couple">
            {person('one', data.full1 || data.nick1, data.parents1)}
            <i aria-hidden="true" data-in>&amp;</i>
            {person('two', data.full2 || data.nick2, data.parents2)}
          </section>}
          {data.quote && <section className="inv-quote"><blockquote data-in><p>{data.quote}</p>{data.quoteBy && <footer>{data.quoteBy}</footer>}</blockquote></section>}
          {!marked && first && <Countdown at={startsAt(first, data.zone)} name={first.name} />}
          <section className="inv-events">
            {style === 'foto' && photos.venue && <img className="inv-venue" data-in src={photos.venue} alt={`Foto ${data.events[0]?.place ?? 'lokasi'}`} loading="lazy" decoding="async" />}
            {data.events.map((event, index) => (
              <article key={index} data-in>
                {style === 'kartun' && !solo && <Drawing className="inv-place-art" html={venueArt(event.place)} />}
                <h2>{event.name}</h2>
                {event.date && <p className="inv-date"><span>{format(event.date, { weekday: 'long' })}</span><strong>{Number(event.date.slice(8))}</strong><span>{format(event.date, { month: 'long', year: 'numeric' })}</span></p>}
                <p>{hours(event, data.zone)}</p>
                <p className="inv-place"><strong>{event.place}</strong>{event.address && <span>{event.address}</span>}</p>
                {event.place && event.date && <p className="inv-links"><a href={mapLink(event)} target="_blank" rel="noopener noreferrer nofollow">Buka peta</a><a href={calendarLink(event, data.zone, couple)} target="_blank" rel="noopener noreferrer nofollow">Simpan ke kalender</a></p>}
              </article>
            ))}
          </section>
          {data.note && <section className="inv-note"><div data-in><h2>Untuk para tamu</h2><p>{data.note}</p></div></section>}
          {data.rsvp && <section className="inv-rsvp"><div data-in><h2>Bisa hadir?</h2><p>Kabari kami lewat WhatsApp.</p><p className="inv-links"><a href={rsvpLink(data, true, guest, kind)} target="_blank" rel="noopener noreferrer nofollow">Saya hadir</a><a href={rsvpLink(data, false, guest, kind)} target="_blank" rel="noopener noreferrer nofollow">Saya berhalangan</a></p></div></section>}
          {lines(data.also).length > 0 && <section className="inv-also"><div data-in><h2>Turut mengundang</h2><ul>{lines(data.also).map((line, index) => <li key={index}>{line}</li>)}</ul></div></section>}
          <section className="inv-end">{data.closing && <p data-in>{data.closing}</p>}<div data-in>{names('p')}</div></section>
          {marked && <footer className="inv-mark"><a href={kind === 'nikah' ? '/undangan/buat' : `/undangan/buat?acara=${kind}`} target={preview ? '_blank' : undefined}>Dibuat gratis di <strong>Ruang Digital</strong></a>{!preview && <a href={whatsappLink(`Halo Ruang Digital, saya mau melaporkan ${invitationTitle(data, kind).toLowerCase().replace(couple.toLowerCase(), couple)}.`)} rel="nofollow">Laporkan undangan ini</a>}</footer>}
        </div>
      </div>
    </div>
  );
}

function Countdown({ at, name }: { at: number; name: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  if (now === null || now >= at) return null;
  const left = Math.floor((at - now) / 1000);
  const parts = [[Math.floor(left / 86400), 'hari'], [Math.floor(left / 3600) % 24, 'jam'], [Math.floor(left / 60) % 60, 'menit'], [left % 60, 'detik']] as const;
  return <section className="inv-count" aria-label={`Menuju ${name}`}>{parts.map(([value, unit]) => <p key={unit}><strong key={value}>{value}</strong><span>{unit}</span></p>)}</section>;
}
