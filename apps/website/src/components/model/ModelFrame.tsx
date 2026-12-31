'use client';

import { useRef, useState, type MouseEvent } from 'react';
import { findModel } from '@ruang-digital/business';
import { EventSite, FoodSite, RepairSite, StoreSite, type Own } from './sites';
import './model.css';

export const SITES: Record<string, (props: { own?: Own | null }) => React.ReactNode> = { 'W-1': FoodSite, 'W-2': RepairSite, 'W-3': EventSite, 'T-1': StoreSite };

const line = { viewBox: '0 0 24 24', width: 22, height: 22, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
const FULL = <svg {...line}><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></svg>;

/** The example runs inside a window of its own, so its buttons never leave this site. */
export function ModelFrame({ code }: { code: string }) {
  const [phone, setPhone] = useState(false);
  const [note, setNote] = useState('');
  const view = useRef<HTMLDivElement>(null);
  const clear = useRef<ReturnType<typeof setTimeout>>(undefined);
  const Site = SITES[code];
  const page = findModel(code)?.page;
  if (!Site && !page) return null;
  const onClick = (event: MouseEvent) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-to],[data-say]');
    const box = view.current;
    if (!target || !box) return;
    if (target.dataset.to) { const part = box.querySelector<HTMLElement>(`[data-part="${target.dataset.to}"]`); if (part) box.scrollTo({ top: part.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 56, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    setNote(target.dataset.say ?? '');
    clearTimeout(clear.current);
    clear.current = setTimeout(() => setNote(''), 4500);
  };
  return (
    <div className={`model-window${phone ? ' is-phone' : ''}${page ? ' is-page' : ''}`}>
      <div className="model-bar">
        <p>Data karangan</p>
        <div role="group" aria-label="Ukuran layar">
          <button type="button" aria-pressed={!phone} aria-label="Tampilan komputer" title="Komputer" onClick={() => setPhone(false)}><svg {...line}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M9 20h6M12 16v4" /></svg></button>
          <button type="button" aria-pressed={phone} aria-label="Tampilan HP" title="HP" onClick={() => setPhone(true)}><svg {...line}><rect x="7" y="2.500" width="10" height="19" rx="2.500" /><path d="M11 18h2" /></svg></button>
        </div>
        {page ? <a className="model-full" href={`/contoh/template/${page}.html`} target="_blank" rel="noopener" aria-label="Buka layar penuh" title="Layar penuh">{FULL}</a>
          : <button type="button" className="model-full" aria-label="Buka layar penuh" title="Layar penuh" onClick={() => { void view.current?.requestFullscreen?.().catch(() => undefined); }}>{FULL}</button>}
      </div>
      {Site ? <div className="model-view" ref={view} onClick={onClick} tabIndex={0} role="region" aria-label="Isi model contoh" translate="no"><Site /></div> : <iframe className="model-view" src={`/contoh/template/${page}.html`} title="Isi model contoh" sandbox="allow-scripts allow-forms" />}
      <p className={note ? 'model-note is-shown' : 'model-note'} role="status">{note}</p>
    </div>
  );
}
