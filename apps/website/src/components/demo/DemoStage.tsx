'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { dressPage, fillPage, findModel } from '@ruang-digital/business';
import { SITES } from '@/components/model/ModelFrame';
import '@/components/model/model.css';

export interface StageValues { name: string; town: string; phone?: string | null; title?: string | null }
/** Where a page made by hand is asked for: with the secret link, or as a shown demo. */
export type HandMade = { token: string } | { id: string };

/** Pages already fetched in this visit. */
const PAGES = new Map<string, Promise<string>>();
const read = (response: Response) => { if (!response.ok) throw new Error(String(response.status)); return response.text(); };
function load(page: string | null, hand?: HandMade): Promise<string> {
  const key = page ?? JSON.stringify(hand);
  let html = PAGES.get(key);
  if (!html) {
    html = page ? fetch(`/contoh/template/${page}.html`).then(read) : fetch('/api/demo/halaman', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: key }).then(read);
    html.catch(() => PAGES.delete(key));
    PAGES.set(key, html);
  }
  return html;
}

/** One website with the visitor's own details in it. It runs in a closed frame that cannot reach this site. */
export function DemoStage({ code, values, hand, label }: { code: string | null; values: StageValues; hand?: HandMade; label: string }) {
  const model = findModel(code), Site = !hand && model ? SITES[model.code] : undefined, page = !hand && !Site ? model?.page ?? null : null;
  const { name, town, phone, title } = values;
  const [html, setHtml] = useState('');
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const [note, setNote] = useState('');
  const clear = useRef<ReturnType<typeof setTimeout>>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const asked = hand && JSON.stringify(hand);
  useEffect(() => {
    if (!page && !asked) return;
    let gone = false;
    setFailed(false);
    load(page, asked ? (JSON.parse(asked) as HandMade) : undefined).then((text) => { if (!gone) setHtml(page ? fillPage(text, page, { name, town, phone, title }, location.origin) : dressPage(text, { name, phone }, location.origin)); }, () => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [page, asked, name, town, phone, title, turn]);

  if (Site) {
    const onClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-to],[data-say]'), view = box.current;
      if (!target || !view) return;
      if (target.dataset.to) { const part = view.querySelector<HTMLElement>(`[data-part="${target.dataset.to}"]`); if (part) view.scrollTo({ top: part.getBoundingClientRect().top - view.getBoundingClientRect().top + view.scrollTop - 56, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
      if (phone && target.dataset.say?.includes('WhatsApp')) { window.open(`https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent('order' in target.dataset ? view.querySelector('blockquote')?.textContent ?? '' : `Halo ${name}, saya mau bertanya.`)}`, '_blank', 'noopener'); return; }
      setNote(target.dataset.say ?? '');
      clearTimeout(clear.current);
      clear.current = setTimeout(() => setNote(''), 4500);
    };
    return <><div className="model-view demo-view" ref={box} onClick={onClick} tabIndex={0} role="region" aria-label={label} translate="no"><Site own={{ name, town, title }} /></div><p className={note ? 'model-note is-shown' : 'model-note'} role="status">{note}</p></>;
  }
  if (failed) return <div className="demo-view demo-wait"><p role="alert">Demonya belum bisa dimuat.</p><button type="button" className="button water button-line" onClick={() => setTurn(turn + 1)}>Coba lagi</button></div>;
  if (!html) return <div className="demo-view demo-wait" role="status">Menyiapkan demo…</div>;
  return <iframe className="demo-view" srcDoc={html} title={label} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" />;
}
