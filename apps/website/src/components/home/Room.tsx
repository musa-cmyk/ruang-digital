'use client';

import { useEffect, useRef } from 'react';
import type { Work } from '@/lib/portfolio';

/** The works hang in a room: two side walls and a back wall. It turns with the pointer on a laptop and with scrolling on a phone. */
export function Room({ works }: { works: Work[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [back, ...sides] = works;
  useEffect(() => {
    const room = ref.current;
    if (!room || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const hero = room.parentElement!;
    const goal = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    let frame = 0;
    const step = () => {
      at.x += (goal.x - at.x) * 0.09;
      at.y += (goal.y - at.y) * 0.09;
      const still = Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) < 0.002;
      room.style.setProperty('--turn', at.x.toFixed(4));
      room.style.setProperty('--tilt', at.y.toFixed(4));
      frame = still ? 0 : requestAnimationFrame(step);
    };
    const aim = (x: number, y: number) => { goal.x = x; goal.y = y; if (!frame) frame = requestAnimationFrame(step); };
    const point = (event: PointerEvent) => { if (event.pointerType === 'mouse') aim(event.clientX / window.innerWidth - 0.5, event.clientY / window.innerHeight - 0.5); };
    const rest = () => aim(0, 0);
    const scroll = () => { const gone = window.scrollY / window.innerHeight; if (gone < 1.4) aim(Math.sin(gone * 4) * 0.5, gone * 0.5); };
    const touch = window.matchMedia('(hover: none)').matches;
    if (touch) window.addEventListener('scroll', scroll, { passive: true });
    else { hero.addEventListener('pointermove', point); hero.addEventListener('pointerleave', rest); }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scroll);
      hero.removeEventListener('pointermove', point);
      hero.removeEventListener('pointerleave', rest);
    };
  }, []);
  if (!back) return null;
  const picture = (work: Work, first = false) => (
    <a key={work.id} href={`/portfolio#${work.slug}`} className="room-work">
      <img src={work.image} alt={`Tampilan ${work.title}`} decoding="async" fetchPriority={first ? 'high' : undefined} />
      <span>{work.title}</span>
    </a>
  );
  return (
    <div className="room" ref={ref}>
      <div className="room-walls">
        <div className="room-wall is-left">{sides.slice(0, 2).map((work) => picture(work))}</div>
        <div className="room-wall is-back">{picture(back, true)}</div>
        <div className="room-wall is-right">{sides.slice(2, 4).map((work) => picture(work))}</div>
      </div>
    </div>
  );
}
