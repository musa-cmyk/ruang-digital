'use client';

import { useRef, useState, type MouseEvent } from 'react';
import { findModel } from '@ruang-digital/business';
import { CashierDemo } from '@/components/home/showroom/CashierDemo';
import { SchoolDemo } from '@/components/home/showroom/SchoolDemo';
import { EventSite, FoodSite, RepairSite, StoreSite } from './sites';
import './model.css';

const SITES: Record<string, () => React.ReactNode> = { 'W-1': FoodSite, 'W-2': RepairSite, 'W-3': EventSite, 'T-1': StoreSite };
const APPS: Record<string, () => React.ReactNode> = { 'K-1': CashierDemo, 'S-1': SchoolDemo };

/** The example runs inside a window of its own, so its buttons never leave this site. */
export function ModelFrame({ code }: { code: string }) {
  const [phone, setPhone] = useState(false);
  const [note, setNote] = useState('');
  const view = useRef<HTMLDivElement>(null);
  const clear = useRef<ReturnType<typeof setTimeout>>(undefined);
  const App = APPS[code];
  if (App) return <div className="model-app showroom-stage"><App /></div>;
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
    <div className={phone ? 'model-window is-phone' : 'model-window'}>
      <div className="model-bar"><p>Model contoh. Nama, harga, dan datanya karangan.</p>{page && <a href={`/contoh/template/${page}.html`} target="_blank" rel="noopener">Buka layar penuh</a>}<div role="group" aria-label="Ukuran layar"><button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Komputer</button><button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>HP</button></div></div>
      {Site ? <div className="model-view" ref={view} onClick={onClick} tabIndex={0} role="region" aria-label="Isi model contoh" translate="no"><Site /></div> : <iframe className="model-view" src={`/contoh/template/${page}.html`} title="Isi model contoh" sandbox="allow-scripts" />}
      <p className={note ? 'model-note is-shown' : 'model-note'} role="status">{note}</p>
    </div>
  );
}
