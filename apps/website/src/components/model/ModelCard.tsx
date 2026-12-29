'use client';

import Link from 'next/link';
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Model } from '@ruang-digital/business';

const WIDTH = 1280;
/** Models that are not a separate file show a picture of the whole page, which scrolls by itself. */
const TALL = ['w-1', 'w-2', 'w-3', 't-1'];
/** A picture. Under a mouse the page itself runs over it. */
export function ModelCard({ model, heading: Heading = 'h2', price }: { model: Model; heading?: 'h2' | 'h3'; price?: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState(false);
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(0.3);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const enter = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !model.page || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    wait.current = setTimeout(() => { setScale(box.current!.clientWidth / WIDTH); setRun(true); }, 250);
  };
  const leave = () => { clearTimeout(wait.current); setRun(false); setReady(false); };
  const code = model.code.toLowerCase();
  const tall = TALL.includes(code);
  return (
    <Link href={`/model/${code}`} onPointerEnter={enter} onPointerLeave={leave}>
      <span className="model-shot" ref={box}>
        <img className={tall ? 'is-tall' : undefined} src={tall ? `/contoh/panjang-${code}.webp` : `/kecil/contoh/model-${code}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" />
        {run && <iframe src={`/contoh/template/${model.page}.html#jalan`} title="" sandbox="allow-scripts" tabIndex={-1} aria-hidden="true" className={ready ? 'is-ready' : undefined} style={{ transform: `scale(${scale})` }} onLoad={() => setReady(true)} />}
      </span>
      <span className="model-name"><Heading>{model.name}</Heading><span className="model-code">{model.code}</span>{price && <span className="model-price">{price}</span>}</span>
    </Link>
  );
}
