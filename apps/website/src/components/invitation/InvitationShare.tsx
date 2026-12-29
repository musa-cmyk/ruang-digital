'use client';

import { useEffect, useState } from 'react';
import { guestLink, occasionOf, type MadeKind } from '@ruang-digital/business';
import { rememberInvitation } from './saved';

function Copy({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const copy = async () => { try { await navigator.clipboard.writeText(text); setState('done'); } catch { setState('failed'); } setTimeout(() => setState('idle'), 2500); };
  return <button type="button" className="share-copy" onClick={copy}><span aria-live="polite">{state === 'done' ? 'Tersalin' : state === 'failed' ? 'Tekan lama untuk menyalin' : label}</span></button>;
}
const chat = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** The link to share, and with Basic one link per guest. The guest list stays in this browser. */
export function InvitationShare({ token, title, address, couple, kind, live, personal }: { token: string; title: string; address: string; couple: string; kind: MadeKind; live: boolean; personal: boolean }) {
  const key = `rd-tamu-${token.slice(0, 16)}`;
  const [origin, setOrigin] = useState('');
  const [guests, setGuests] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => { rememberInvitation(token, title); setOrigin(window.location.origin); try { setGuests(localStorage.getItem(key) ?? ''); } catch { /* starts empty */ } setReady(true); }, [token, title, key]);
  useEffect(() => { if (ready) try { localStorage.setItem(key, guests); } catch { /* the list on screen still works */ } }, [ready, key, guests]);
  const link = `${origin || 'https://ruangdigital-id.pages.dev'}${address}`;
  const words = (guest: string, url: string) => kind !== 'nikah' && kind !== 'ulang-tahun' ? `${guest ? `Kepada Yth. ${guest}\n\n` : ''}Dengan hormat, kami mengundang Bapak/Ibu/Saudara ke acara ${occasionOf({ nick1: couple, nick2: '' }, kind)}. Undangannya bisa dibuka di sini:\n${url}` : kind === 'ulang-tahun' ? `${guest ? `Untuk ${guest}\n\n` : ''}Kami mengundangmu ke ulang tahun ${couple}. Undangannya bisa dibuka di sini:\n${url}` : `${guest ? `Kepada Yth. ${guest}\n\n` : ''}Dengan hormat, kami mengundang Bapak/Ibu/Saudara ke pernikahan ${couple}. Undangannya bisa dibuka di sini:\n${url}`;
  const names = [...new Set(guests.split('\n').map((name) => name.trim().replace(/\s+/g, ' ')).filter(Boolean))].slice(0, 500);
  return (
    <>
      {live && (
        <div className="share-link">
          <p className="share-address" translate="no">{link.replace(/^https?:\/\//, '')}</p>
          <div className="actions"><Copy text={link} label="Salin tautan" /><a className="share-copy" href={chat(words('', link))} target="_blank" rel="noopener noreferrer">Bagikan lewat WhatsApp</a><a className="share-copy" href={address} target="_blank" rel="noopener">Buka undangan</a></div>
        </div>
      )}
      {live && personal && (
        <section className="share-guests">
          <h2>Tautan per tamu</h2>
          <div className="field"><label htmlFor="tamu">Nama tamu, satu baris satu nama</label><textarea id="tamu" rows={5} value={guests} placeholder={'Bapak Contoh dan keluarga\nIbu Contoh'} onChange={(event) => setGuests(event.target.value)} /></div>
          {names.length > 0 && <ul>{names.map((name) => { const url = guestLink(link, name); return <li key={name}><span translate="no">{name}</span><Copy text={url} label="Salin" /><a className="share-copy" href={chat(words(name, url))} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>; })}</ul>}
          <p>Daftar ini hanya tersimpan di perangkatmu.</p>
        </section>
      )}
      <div className="share-keep">
        <p>Mau mengubah undangan nanti? Simpan halaman ini, dan jangan bagikan alamatnya.</p>
        <Copy text={`${origin}/undangan/ubah/${token}`} label="Salin tautan ubah" />
      </div>
    </>
  );
}
