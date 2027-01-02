'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useRobot } from '@/components/robot/useRobot';
import type { Work } from '@/lib/portfolio';

/** For the free works: what should be added or repaired. */
export function FeedbackButton({ work, className, children }: { work: Pick<Work, 'id' | 'title'>; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>{children}</button>
      {open && <FeedbackDialog work={work} onClose={() => setOpen(false)} />}
    </>
  );
}

function FeedbackDialog({ work, onClose }: { work: Pick<Work, 'id' | 'title'>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id] = useState(() => crypto.randomUUID());
  const [state, setState] = useState<'writing' | 'sending' | 'sent'>('writing');
  const [problem, setProblem] = useState<string | null>(null);
  const field = useId();
  const robot = useRobot();
  useEffect(() => { const box = dialog.current; if (box && !box.open) box.showModal(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setState('sending'); setProblem(null);
    let failed = 'Belum terkirim. Periksa koneksi, lalu coba lagi.';
    try {
      const answer = await robot.send('/api/masukan', { id, item: work.id, message: data.get('message'), name: data.get('name'), situs: data.get('situs') });
      if (answer.ok) { setState('sent'); return; }
      failed = ((await answer.json()) as { message?: string }).message ?? failed;
    } catch { /* told below */ }
    setProblem(failed); setState('writing');
  }

  return (
    <dialog ref={dialog} className="feedback" aria-labelledby={`${field}-title`} onClose={onClose} onClick={(event) => { if (event.target === dialog.current && state !== 'writing') dialog.current?.close(); }}>
      {state === 'sent' ? (
        <div className="feedback-sent" role="status"><h2 id={`${field}-title`}>Masukanmu terkirim</h2><p>Terima kasih. Kami baca dan pertimbangkan untuk versi berikutnya.</p><button type="button" className="button button-dark" autoFocus onClick={() => dialog.current?.close()}>Tutup</button></div>
      ) : (
        <form className="form" onSubmit={submit}>
          <h2 id={`${field}-title`}>Masukan untuk {work.title}</h2>
          <div className="sr-only" aria-hidden="true"><label>Situs<input name="situs" tabIndex={-1} autoComplete="off" /></label></div>
          <div className="field"><label htmlFor={`${field}-message`}>Apa yang perlu ditambah atau diperbaiki?</label><textarea id={`${field}-message`} name="message" rows={4} required minLength={5} maxLength={600} autoFocus /></div>
          <div className="field"><label htmlFor={`${field}-name`}>Nama (boleh kosong)</label><input id={`${field}-name`} name="name" maxLength={60} autoComplete="name" /></div>
          {problem && <p className="field-error" role="alert">{problem}</p>}
          {robot.box}
          <div className="feedback-actions"><button type="submit" className="button button-dark" disabled={state === 'sending'}>{state === 'sending' ? 'Mengirim...' : 'Kirim masukan'}</button><button type="button" className="button button-line" onClick={() => dialog.current?.close()}>Batal</button></div>
        </form>
      )}
    </dialog>
  );
}
