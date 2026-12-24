'use client';

import { useRef, type PointerEvent } from 'react';
import type { Work } from '@/lib/portfolio';

/** The works hang in a room: two side walls and a back wall. The room turns slightly with the pointer. */
export function Room({ works }: { works: Work[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const turn = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !ref.current) return;
    ref.current.style.setProperty('--turn', String(event.clientX / window.innerWidth - 0.5));
  };
  const [back, ...sides] = works;
  if (!back) return null;
  const picture = (work: Work, first = false) => (
    <a key={work.id} href={`/portfolio#${work.slug}`} className="room-work">
      <img src={work.image} alt={`Tampilan ${work.title}`} decoding="async" fetchPriority={first ? 'high' : undefined} />
      <span>{work.title}</span>
    </a>
  );
  return (
    <div className="room" ref={ref} onPointerMove={turn} onPointerLeave={() => ref.current?.style.setProperty('--turn', '0')}>
      <div className="room-walls">
        <div className="room-wall is-left">{sides.slice(0, 2).map((work) => picture(work))}</div>
        <div className="room-wall is-back">{picture(back, true)}</div>
        <div className="room-wall is-right">{sides.slice(2, 4).map((work) => picture(work))}</div>
      </div>
    </div>
  );
}
