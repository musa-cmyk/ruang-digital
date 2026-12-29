'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { INVITATION_KINDS, INVITATION_STYLES, type InvitationKind, type InvitationStyle } from '@ruang-digital/business';
import { whatsappLink } from '@/lib/site';
import { KindPicture } from './KindPicture';
import './kinds.css';

const STYLES = Object.keys(INVITATION_STYLES) as InvitationStyle[];

/** The menu of occasions. The open ones have real designs (`shelves`); the others show what is coming. `#undangan-aqiqah` opens one directly. */
export function Kinds({ shelves }: { shelves: Partial<Record<InvitationKind, ReactNode>> }) {
  const [open, setOpen] = useState<InvitationKind>('nikah');
  useEffect(() => {
    const read = () => { const wanted = window.location.hash.replace('#undangan-', ''); const kind = INVITATION_KINDS.find((item) => item.id === wanted); if (kind) setOpen(kind.id); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const choose = (id: InvitationKind) => { setOpen(id); window.history.replaceState(window.history.state, '', id === 'nikah' ? '#undangan' : `#undangan-${id}`); };
  return (
    <>
      <div className="kinds" role="group" aria-label="Jenis acara">
        {INVITATION_KINDS.map((kind) => <button key={kind.id} type="button" className={`is-${kind.id}`} aria-pressed={open === kind.id} onClick={() => choose(kind.id)}><span><KindPicture kind={kind.id} /></span><strong>{kind.name}</strong></button>)}
      </div>
      {INVITATION_KINDS.map((kind) => (
        <div key={kind.id} hidden={open !== kind.id}>
          {kind.open ? shelves[kind.id] : (
            <>
              <div className="shelf-head">
                <h2>{kind.title}</h2>
                <p className="rack-sums"><a className="button water button-dark" href={whatsappLink(`Halo Ruang Digital, tolong kabari saya kalau ${kind.title.toLowerCase()} sudah bisa dibuat.`)}>Kabari kalau sudah buka</a></p>
              </div>
              <ul className="invites kind-cards">{STYLES.map((style) => (
                <li key={style}>
                  <div className={`kind-card is-${kind.id} is-${style}`} aria-hidden="true">
                    <small>{kind.line}</small><b>{kind.sample}</b>
                    {style !== 'polos' && <span><KindPicture kind={kind.id} /></span>}
                  </div>
                  <p><strong>{INVITATION_STYLES[style]}</strong><em>Segera</em></p>
                </li>
              ))}
                <KindAsk title={kind.title} />
              </ul>
            </>
          )}
        </div>
      ))}
    </>
  );
}

/** The last card of a short shelf: send us an example you like. */
export const KindAsk = ({ title }: { title: string }) => <li><a className="kind-ask" href={whatsappLink(`Halo Ruang Digital, saya punya contoh ${title.toLowerCase()} yang saya suka. Berikut contohnya: `)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16.500V19a1.500 1.500 0 0 0 1.500 1.500h13A1.500 1.500 0 0 0 20 19v-2.500M12 15.500v-12M7.500 8L12 3.500 16.500 8" /></svg><strong>Punya contoh yang kamu suka? Kirim ke kami</strong></a></li>;
