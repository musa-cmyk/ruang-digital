'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { CHARACTERS, TESTIMONIAL_LIMITS as LIMIT, plainQuote } from '@ruang-digital/business';
import { Character } from '@ruang-digital/ui/components/character';
import { Voice } from '@/components/home/Voice';
import { SITE } from '@/lib/site';
import { send } from './actions';

export function VoiceForm({ token, recipient }: { token: string; recipient: string }) {
  const [state, action, pending] = useActionState(send, { sent: false, problem: null, value: null });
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
        <input type="hidden" name="token" value={token} />
        <div className="field"><label htmlFor="quote">Bagaimana hasil pekerjaannya?</label><textarea id="quote" name="quote" rows={5} required minLength={LIMIT.quoteMin} maxLength={LIMIT.quoteMax} value={quote} onChange={(event) => setQuote(event.target.value)} aria-describedby="quote-note" /><p id="quote-note" className="form-note">Satu dua kalimat cukup. Tanda petiknya otomatis. {quote.length}/{LIMIT.quoteMax}</p></div>
        <div className="field-pair">
          <div className="field"><label htmlFor="name">Nama</label><input id="name" name="name" required minLength={2} maxLength={LIMIT.name} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div className="field"><label htmlFor="role">Usaha atau pekerjaan (boleh kosong)</label><input id="role" name="role" maxLength={LIMIT.role} value={role} onChange={(event) => setRole(event.target.value)} /></div>
        </div>
        <fieldset><legend>Pilih karaktermu</legend><div className="faces">{Object.entries(CHARACTERS).map(([id, label]) => <label key={id}><input type="radio" name="avatar" value={id} checked={avatar === id} onChange={() => setAvatar(id)} /><Character id={id} /><span className="sr-only">{label}</span></label>)}</div></fieldset>
        <label className="voice-allow"><input type="checkbox" name="allowed" required />Nama dan kalimat ini boleh ditampilkan di situs Ruang Digital.</label>
        {state.problem && <div ref={outcome} tabIndex={-1} role="alert" className="form-failed"><p>{state.problem}</p></div>}
        <div><button type="submit" className="button water button-dark" disabled={pending}>{pending ? 'Mengirim...' : 'Kirim testimoni'}</button></div>
      </form>
      <aside aria-hidden="true"><p>Tampilannya di situs</p>{preview}</aside>
    </div>
  );
}
