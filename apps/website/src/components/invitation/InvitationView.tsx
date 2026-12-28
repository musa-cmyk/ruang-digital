'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { firstEvent, guestFrom, hours, longDate, mapLink, startsAt, type InvitationData, type InvitationModel } from '@ruang-digital/business';
import { whatsappLink } from '@/lib/site';
import './invitation.css';

const month = (date: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
const weekday = (date: string) => new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
const shortDate = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

/** The invitation itself: the same component on the real page and in the small phone beside the form. */
export function InvitationView({ data, model, marked, preview = false, open: openFirst = false }: { data: InvitationData; model: InvitationModel; marked: boolean; preview?: boolean; open?: boolean }) {
  const [open, setOpen] = useState(openFirst);
  const [covered, setCovered] = useState(!openFirst);
  const [guest, setGuest] = useState('');
  const content = useRef<HTMLDivElement>(null);
  const first = firstEvent(data);
  // The name of the guest sits after the # sign, so it stays in the browser.
  useEffect(() => {
    if (preview || marked) return;
    const read = () => setGuest(guestFrom(window.location.hash));
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [preview, marked]);
  // On the real page the page itself scrolls, so it is held still while the cover is closed.
  useEffect(() => {
    if (preview || open) return;
    document.documentElement.classList.add('inv-hold');
    return () => document.documentElement.classList.remove('inv-hold');
  }, [preview, open]);
  const lift = () => { setOpen(true); content.current?.focus({ preventScroll: true }); setTimeout(() => setCovered(false), 1000); };
  const names = (Tag: 'h1' | 'p') => <Tag className="inv-names"><span>{data.nick1}</span><i>&amp;</i><span>{data.nick2}</span></Tag>;
  const guestName = guest || (preview && !marked ? 'Nama tamu' : '');
  return (
    <div className={`inv is-${model}${open ? ' is-open' : ''}${preview ? ' is-preview' : ''}`} translate="no" style={{ '--long': Math.max(data.nick1.length, data.nick2.length, 4), '--both': data.nick1.length + data.nick2.length + 3 } as CSSProperties}>
      {covered && (
        <div className="inv-cover" inert={open} aria-hidden={open}>
          <div className="inv-art" />
          <div className="inv-words">
            <p>Undangan pernikahan</p>
            {names('p')}
            {first && <p>{shortDate(first.date)}</p>}
            {guestName && <p className="inv-guest">Kepada Yth.<strong>{guestName}</strong></p>}
            <button type="button" onClick={lift}>Buka undangan</button>
          </div>
        </div>
      )}
      <div className="inv-inside" ref={content} tabIndex={-1} inert={!open}>
        <header className="inv-hero">
          <div className="inv-art" />
          <div className="inv-words"><p>Pernikahan</p>{names('h1')}{first && <p>{longDate(first.date)}</p>}</div>
        </header>
        <div className="inv-rest">
          {data.opening && <section className="inv-greet"><p>{data.opening}</p></section>}
          <section className="inv-couple">
            <div><h2>{data.full1 || data.nick1}</h2>{data.parents1 && <p>{data.parents1}</p>}</div>
            <i aria-hidden="true">&amp;</i>
            <div><h2>{data.full2 || data.nick2}</h2>{data.parents2 && <p>{data.parents2}</p>}</div>
          </section>
          {!marked && first && <Countdown at={startsAt(first, data.zone)} name={first.name} />}
          <section className="inv-events">
            {data.events.map((event, index) => (
              <article key={index}>
                <h2>{event.name}</h2>
                {event.date && <p className="inv-date"><span>{weekday(event.date)}</span><strong>{Number(event.date.slice(8))}</strong><span>{month(event.date)}</span></p>}
                <p>{hours(event, data.zone)}</p>
                <p className="inv-place"><strong>{event.place}</strong>{event.address && <span>{event.address}</span>}</p>
                {event.place && <a href={mapLink(event)} target="_blank" rel="noopener noreferrer nofollow">Buka peta</a>}
              </article>
            ))}
          </section>
          <section className="inv-end">{data.closing && <p>{data.closing}</p>}{names('p')}</section>
          {marked && <footer className="inv-mark"><a href="/undangan/buat" target={preview ? '_blank' : undefined}>Dibuat gratis di <strong>Ruang Digital</strong></a>{!preview && <a href={whatsappLink(`Halo Ruang Digital, saya mau melaporkan undangan ${data.nick1} & ${data.nick2}.`)} rel="nofollow">Laporkan undangan ini</a>}</footer>}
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
  return <section className="inv-count" aria-label={`Menuju ${name}`}>{parts.map(([value, unit]) => <p key={unit}><strong>{value}</strong><span>{unit}</span></p>)}</section>;
}
