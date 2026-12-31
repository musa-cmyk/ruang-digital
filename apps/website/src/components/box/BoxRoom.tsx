'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { BoxCard, BoxKind, BoxPage } from '@/lib/boxqu';
import { rupiah, TAGS } from '@ruang-digital/business';
import { TagIcon } from '@/components/layout/TagIcon';
import { whatsappLink } from '@/lib/site';
import { Kardus } from './Kardus';
import './box.css';

const KINDS: Array<{ id: BoxKind | ''; name: string }> = [{ id: '', name: 'Semua' }, { id: 'TEMPLATE', name: 'Template website' }, { id: 'UNDANGAN', name: 'Undangan' }, { id: 'JURNAL', name: 'Buku dan jurnal' }, { id: 'APLIKASI', name: 'Aplikasi gratis' }];
interface Room { key: string; holder: string; number: number; items: Array<{ code: string; title: string; note: string | null; picture: string | null; link: string | null; size: number | null; ready: boolean }> }
const PEEK = ['/kecil/contoh/undangan/tumpeng.webp', '/kecil/contoh/model-w-12.webp', '/kecil/contoh/undangan/samsa.webp'];
const weight = (size: number) => (size > 1_000_000 ? `${(size / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(size / 1000))} KB`);

/** The store room: everything can be looked at by anyone, a dozen cards at a time. A key opens what its holder has paid for. */
export function BoxRoom({ first }: { first: BoxPage }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<BoxKind | ''>('');
  const [words, setWords] = useState('');
  const [cards, setCards] = useState<BoxCard[]>(first.items);
  const [total, setTotal] = useState(first.total);
  const [help, setHelp] = useState({ meant: first.meant, tags: first.tags, asked: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const [room, setRoom] = useState<Room | null>(null);
  const [key, setKey] = useState('');
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null);
  const [hint, setHint] = useState<{ bad: boolean; text: string } | null>(null);
  const [waiting, setWaiting] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const fresh = useRef(true);
  const mine = useRef<HTMLElement>(null);
  const list = useRef<HTMLElement>(null);

  const load = useCallback(async (start: number, wanted: BoxKind | '', query: string) => {
    const now = ++turn.current;
    setState('busy');
    try {
      const response = await fetch(`/api/boxqu?${new URLSearchParams({ jenis: wanted, cari: query.trim(), mulai: String(start) })}`);
      if (!response.ok) throw new Error();
      const page = (await response.json()) as BoxPage;
      if (now !== turn.current) return;
      setCards((shown) => { const have = new Set(start ? shown.map((card) => card.id) : []); return [...(start ? shown : []), ...page.items.filter((card) => !have.has(card.id))]; });
      setTotal(page.items.length ? page.total : start);
      if (start === 0) setHelp({ meant: page.meant, tags: page.tags, asked: query.trim() });
      setState('idle');
    } catch { if (now === turn.current) setState('failed'); }
  }, []);
  // A tag under a model leads here: /boxqu?cari=bazar
  useEffect(() => { const asked = new URLSearchParams(window.location.search).get('cari'); if (asked) { setWords(asked.slice(0, 60)); list.current?.scrollIntoView({ block: 'start' }); } }, []);
  // A new search waits until the visitor stops typing for a moment.
  useEffect(() => {
    if (fresh.current) { fresh.current = false; return; }
    const wait = setTimeout(() => void load(0, kind, words), words ? 280 : 0);
    return () => clearTimeout(wait);
  }, [kind, words, load]);
  // More cards come when the end of the list is almost in view.
  useEffect(() => {
    if (state !== 'idle' || cards.length >= total || !end.current) return;
    const watch = new IntersectionObserver(([entry]) => { if (entry!.isIntersecting) void load(cards.length, kind, words); }, { rootMargin: '500px' });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [state, cards.length, total, kind, words, load]);

  const ask = async (body: object) => {
    const response = await fetch('/api/boxqu/kunci', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const answer = (await response?.json().catch(() => null)) as (Room & { url?: string; message?: string }) | null;
    if (!response?.ok || !answer) throw new Error(answer?.message ?? 'Koneksi terputus. Coba lagi.');
    return answer;
  };
  const unlock = useCallback(async (value: string) => {
    setNote(null); setWaiting('kunci');
    try { const answer = await ask({ kunci: value }); setRoom(answer); setKey(answer.key); setOpen(true); setTimeout(() => { mine.current?.focus({ preventScroll: true }); mine.current?.scrollIntoView({ block: 'start' }); }, 60); }
    catch (error) { setRoom(null); setNote({ bad: true, text: (error as Error).message }); }
    setWaiting('');
  }, []);
  // The key in a link sits after the # sign, so it stays in the browser until it is used.
  useEffect(() => {
    const read = () => { const value = decodeURIComponent(window.location.hash.slice(1)); if (value) { setKey(value); void unlock(value); } };
    read();
    window.addEventListener('hashchange', read);
    const wait = setTimeout(() => setOpen(true), 650);
    return () => { window.removeEventListener('hashchange', read); clearTimeout(wait); };
  }, [unlock]);
  async function take(code: string, title: string, free = false) {
    const tell = free ? setHint : setNote;
    tell(null); setWaiting(code);
    try { const { url } = await ask({ kunci: free ? null : room!.key, kode: code }); window.location.assign(url!); tell({ bad: false, text: `${title} sedang diunduh.` }); }
    catch (error) { tell({ bad: true, text: (error as Error).message }); }
    setWaiting('');
  }

  return (
    <>
      <section className="wrap box-head">
        <div>
          <h1 translate="no">BoxQu</h1>
          <p>Gudang semua karya Ruang Digital.</p>
          <label className="box-search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20.500 20.500" /></svg><span className="sr-only">Cari di gudang</span><input type="search" value={words} maxLength={60} placeholder="Cari wisuda, toko, jurnal..." onChange={(event) => setWords(event.target.value)} /></label>
          <p className="box-meant" role="status">{help.meant && <>Maksudmu <button type="button" onClick={() => setWords(help.meant!)}>{help.meant}</button>?</>}</p>
          {help.tags.length > 0 && <div className="tags" role="group" aria-label={help.asked && total > 0 ? 'Yang serupa' : 'Sering dicari'}>{help.tags.slice(0, 7).map((id) => <button key={id} type="button" onClick={() => { setKind(''); setWords(TAGS[id].name); }}><TagIcon name={TAGS[id].icon} size={18} />{TAGS[id].name}</button>)}</div>}
          <details className="box-key" open={Boolean(room) || undefined}>
            <summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12.500L19.500 4M16 7.500l3 3" /></svg>Punya kunci?</summary>
            <form onSubmit={(event: FormEvent) => { event.preventDefault(); void unlock(key); }}>
              <input aria-label="Kunci BoxQu" value={key} maxLength={20} placeholder="K7MQ-2XWP-9HTD" autoComplete="off" autoCapitalize="characters" spellCheck={false} translate="no" onChange={(event) => setKey(event.target.value)} />
              <button type="submit" className="button button-lime" disabled={waiting === 'kunci' || !key.trim()}>{waiting === 'kunci' ? 'Membuka...' : 'Buka'}</button>
            </form>
          </details>
          {note && !room && <p role={note.bad ? 'alert' : 'status'} className={note.bad ? 'field-error' : undefined}>{note.text}</p>}
        </div>
        <Kardus open={open} pictures={PEEK} onClick={() => setOpen(!open)} />
      </section>

      {room && <section className="wrap box-mine" ref={mine} tabIndex={-1} aria-labelledby="milikmu">
        <div className="shelf-head"><h2 id="milikmu">{`Milik ${room.holder}`}</h2><p>Simpan kuncinya, dan jangan bagikan ke orang lain.</p></div>
        {note && <p role={note.bad ? 'alert' : 'status'} className={note.bad ? 'field-error' : 'box-note'}>{note.text}</p>}
        {room.items.length > 0 ? <ul>{room.items.map((item) => (
          <li key={item.code}>{item.picture ? <img src={item.picture} alt="" width={96} height={60} loading="lazy" decoding="async" /> : <i aria-hidden="true" />}<p><strong>{item.title}</strong><span>{item.size ? `${item.code}, ${weight(item.size)}` : item.code}</span></p>
            {item.ready ? <button type="button" className="button button-dark" disabled={waiting === item.code} onClick={() => void take(item.code, item.title)}>{waiting === item.code ? 'Menyiapkan...' : 'Unduh'}</button> : <a className="button button-line" href={whatsappLink(`Halo Ruang Digital, saya mau meminta berkas ${item.code} dengan kunci BoxQu nomor ${room.number}.`)}>Minta berkasnya</a>}</li>
        ))}</ul> : <p>Isinya sedang disiapkan. Hubungi kami lewat WhatsApp kalau lama.</p>}
      </section>}

      <section className="wrap box-room" aria-label="Isi gudang" ref={list}>
        <div className="model-kinds" role="group" aria-label="Jenis karya">{KINDS.map((item) => <button key={item.id} type="button" aria-pressed={kind === item.id} onClick={() => setKind(item.id)}>{item.name}</button>)}</div>
        <p className="box-count" role="status">{words.trim() !== help.asked && state !== 'failed' ? 'Mencari...' : total > 0 ? (help.asked ? `${total} karya untuk ${help.meant ?? help.asked}` : `${total} karya`) : state === 'busy' ? 'Mencari...' : 'Belum ada yang cocok. Coba kata lain.'}</p>
        {hint && <p role={hint.bad ? 'alert' : 'status'} className={`box-hint${hint.bad ? ' is-bad' : ''}`}>{hint.text}</p>}
        <ul className={`box-grid${state === 'busy' ? ' is-busy' : ''}`}>{cards.map((card) => {
          const inside = <><span className={card.tall ? 'box-pic is-tall' : 'box-pic'}>{card.picture ? <img src={card.picture} alt="" loading="lazy" decoding="async" /> : <b aria-hidden="true">{card.title.slice(0, 1)}</b>}</span><strong>{card.title}</strong><em>{card.made ? 'Pesan' : card.price ? rupiah(card.price) : 'Gratis'}</em>{card.own && <small>{card.own}</small>}</>;
          return <li key={card.id}>{!card.href && card.free ? <button type="button" disabled={waiting === card.id} onClick={() => void take(card.id, card.title, true)}>{inside}<u>{waiting === card.id ? 'Menyiapkan...' : 'Unduh'}</u></button> : !card.href ? <a href={whatsappLink(`Halo Ruang Digital, saya tertarik dengan ${card.title} (${card.id}) di BoxQu.`)} target="_blank" rel="noopener noreferrer">{inside}</a> : card.href.startsWith('/') ? <Link href={card.href} prefetch={false}>{inside}</Link> : <a href={card.href} target="_blank" rel="noopener noreferrer">{inside}</a>}</li>;
        })}</ul>
        <div ref={end} className="box-end">{state === 'failed' ? <button type="button" className="button water button-line" onClick={() => void load(cards.length, kind, words)}>Coba muat lagi</button> : cards.length < total && <button type="button" className="button water button-line" disabled={state === 'busy'} onClick={() => void load(cards.length, kind, words)}>{state === 'busy' ? 'Memuat...' : 'Muat lagi'}</button>}</div>
      </section>
    </>
  );
}
