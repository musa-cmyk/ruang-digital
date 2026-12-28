'use client';

import Link from 'next/link';
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { Model } from '@ruang-digital/business';

const WIDTH = 1280;

/** The picture stands still. Under the pointer its page starts running over the picture. */
function Tile({ model, copy }: { model: Model; copy: boolean }) {
  const [scale, setScale] = useState(0);
  const [ready, setReady] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const code = model.code.toLowerCase();
  const enter = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'mouse' || !model.page || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const width = event.currentTarget.querySelector('.model-shot')!.clientWidth;
    wait.current = setTimeout(() => setScale(width / WIDTH), 350);
  };
  const leave = () => { clearTimeout(wait.current); setScale(0); setReady(false); };
  return (
    <li aria-hidden={copy || undefined}>
      <Link href={`/model/${code}`} tabIndex={copy ? -1 : undefined} onPointerEnter={enter} onPointerLeave={leave}>
        <span className="model-shot">
          <img src={`/contoh/model-${code}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" draggable={false} />
          {scale > 0 && <iframe src={`/contoh/template/${model.page}.html#jalan`} title="" sandbox="allow-scripts" tabIndex={-1} aria-hidden="true" className={ready ? 'is-ready' : undefined} style={{ transform: `scale(${scale})` }} onLoad={() => setReady(true)} />}
        </span>
        <strong>{model.name}</strong><span className="model-kind">{model.code}</span>
      </Link>
    </li>
  );
}

/** Two rings: the same row twice, moved by exactly one half. The first goes right, the second left. */
export function ModelRows({ rows }: { rows: [Model[], Model[]] }) {
  return (
    <div className="model-rows">
      {rows.map((row, index) => (
        <div key={index} onBlur={(event) => { event.currentTarget.scrollLeft = 0; }}>
          <ul className={index ? undefined : 'is-back'} style={{ '--time': `${row.length * 8}s` } as CSSProperties}>
            {[false, true].map((copy) => row.map((model) => <Tile key={`${copy}-${model.code}`} model={model} copy={copy} />))}
          </ul>
        </div>
      ))}
    </div>
  );
}
