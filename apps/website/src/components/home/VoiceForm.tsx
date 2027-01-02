'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { CHARACTERS, TESTIMONIAL_LIMITS as LIMIT, plainQuote } from '@ruang-digital/business';
import { Character } from '@ruang-digital/ui/components/character';
import { Voice } from './Voice';
import { useRobot } from '@/components/robot/useRobot';
import { SITE } from '@/lib/site';

export interface SendState { sent: boolean; problem: string | null; /** The robot check was used up: a fresh one is worth one more try. */ robot?: boolean }

/** For a client with a secret link (token), or for any visitor. */
export function VoiceForm({ send, token, recipient = '', visitor }: { send: (state: SendState, form: FormData) => Promise<SendState>; token?: string; recipient?: string; visitor?: boolean }) {
  const robot = useRobot(Boolean(visitor));
  const [state, action, pending] = useActionState(async (before: SendState, form: FormData) => {
    if (!visitor) return send(before, form);
    form.set('robot', (await robot.take()) ?? '');
    const first = await send(before, form);
    if (!first.robot) return first;
    form.set('robot', (await robot.take()) ?? '');
    return send(before, form);
  }, { sent: false, problem: null });
  const [id, setId] = useState('');
  const [about, setAbout] = useState('');
  useEffect(() => setId(crypto.randomUUID()), []);
  const [name, setName] = useState(recipient.slice(0, LIMIT.name));
  const [role, setRole] = useState('');
  const [quote, setQuote] = useState('');
  const [avatar, setAvatar] = useState('pria');
  const outcome = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state.sent || state.problem) outcome.current?.focus(); }, [state]);

  const preview = <Voice quote={plainQuote(quote) || 'Kalimatmu muncul di sini.'} name={name || 'Namamu'} role={role} avatar={avatar} />;
  if (state.sent) return <div ref={outcome} tabIndex={-1} className="form-sent voice-sent"><h2>Terkirim, terima kasih</h2><p>{SITE.owner} membacanya dulu sebelum tampil di beranda.</p>{preview}</div>;
  return (
    <div className="voice-write">
      <form action={action} className="form">
        {token && <input type="hidden" name="token" value={token} />}
        {visitor && <><input type="hidden" name="id" value={id} /><div className="sr-only" aria-hidden="true"><label>Situs<input name="situs" tabIndex={-1} autoComplete="off" /></label></div>
          <div className="field"><label htmlFor="about">Apa yang kamu pakai?</label><input id="about" name="about" required maxLength={100} placeholder="Misalnya Bedugin, Konverta, atau website toko" value={about} onChange={(event) => setAbout(event.target.value)} aria-describedby="about-note" /><p id="about-note" className="form-note">Hanya dibaca pengelola, tidak ditampilkan.</p></div></>}
        <div className="field"><label htmlFor="quote">{visitor ? 'Bagaimana pengalamanmu?' : 'Bagaimana hasil pekerjaannya?'}</label><textarea id="quote" name="quote" rows={5} required minLength={LIMIT.quoteMin} maxLength={LIMIT.quoteMax} value={quote} onChange={(event) => setQuote(event.target.value)} aria-describedby="quote-note" /><p id="quote-note" className="form-note">Satu dua kalimat cukup. Tanda petiknya otomatis. {quote.length}/{LIMIT.quoteMax}</p></div>
        <div className="field-pair">
          <div className="field"><label htmlFor="name">Nama</label><input id="name" name="name" required minLength={2} maxLength={LIMIT.name} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div className="field"><label htmlFor="role">Usaha atau pekerjaan (boleh kosong)</label><input id="role" name="role" maxLength={LIMIT.role} value={role} onChange={(event) => setRole(event.target.value)} /></div>
        </div>
        <fieldset><legend>Pilih karaktermu</legend><div className="faces">{Object.entries(CHARACTERS).map(([id, label]) => <label key={id}><input type="radio" name="avatar" value={id} checked={avatar === id} onChange={() => setAvatar(id)} /><Character id={id} /><span className="sr-only">{label}</span></label>)}</div></fieldset>
        <label className="voice-allow"><input type="checkbox" name="allowed" required />Nama dan kalimat ini boleh ditampilkan di situs Ruang Digital.</label>
        {state.problem && <div ref={outcome} tabIndex={-1} role="alert" className="form-failed"><p>{state.problem}</p></div>}
        {robot.box}
        <div><button type="submit" className="button water button-dark" disabled={pending}>{pending ? 'Mengirim...' : visitor ? 'Kirim ulasan' : 'Kirim testimoni'}</button></div>
      </form>
      <aside aria-hidden="true"><p>Tampilannya di situs</p>{preview}</aside>
    </div>
  );
}
