'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Model } from '@ruang-digital/business';
import { enter, hold, leave, release, type Card } from './showing';

const WIDTH = 1280;
/** Models that are not a separate file show a picture of the whole page, which scrolls by itself. */
const TALL = ['w-1', 'w-2', 'w-3', 't-1'];
/** A picture first. When it is the card's turn its page runs over the picture and is removed again afterwards. */
export function ModelCard({ model, heading: Heading = 'h2' }: { model: Model; heading?: 'h2' | 'h3' }) {
  const box = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState(false);
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const element = box.current;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!element || !model.page || saving || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card: Card = (on) => { setRun(on); if (!on) setReady(false); };
    const size = new ResizeObserver(() => setScale(element.clientWidth / WIDTH));
    const view = new IntersectionObserver(([entry]) => (entry!.isIntersecting ? enter : leave)(card), { threshold: 0.6 });
    const link = element.closest('a')!;
    const stop = new AbortController();
    link.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') hold(card); }, stop);
    link.addEventListener('pointerleave', () => release(card), stop);
    size.observe(element); view.observe(element);
    return () => { size.disconnect(); view.disconnect(); stop.abort(); leave(card); };
  }, [model.page]);
  const code = model.code.toLowerCase();
  const tall = TALL.includes(code);
  return (
    <Link href={`/model/${code}`}>
      <span className="model-shot" ref={box}>
        <img className={tall ? 'is-tall' : undefined} src={`/contoh/${tall ? 'panjang' : 'model'}-${code}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" />
        {run && <iframe src={`/contoh/template/${model.page}.html#jalan`} title="" sandbox="allow-scripts" tabIndex={-1} aria-hidden="true" className={ready ? 'is-ready' : undefined} style={{ transform: `scale(${scale})` }} onLoad={() => setReady(true)} />}
      </span>
      <span className="model-code">{model.code}</span><Heading>{model.name}</Heading><p>{model.for}</p>
    </Link>
  );
}
