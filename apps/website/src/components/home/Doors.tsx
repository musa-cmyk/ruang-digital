'use client';

import { small } from '@/lib/small';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

const DOORS = [
  { id: 'warung', at: 50, wide: 50, name: 'Warung dan toko', screen: '/karya/tb-putra-sr.webp', href: '/portfolio/tb-putra-sr' },
  { id: 'sekolah', at: 56, wide: 52, name: 'Sekolah', screen: '/karya/iqraapp.webp', href: '/portfolio/iqraapp' },
  { id: 'batik', at: 71, wide: 58, name: 'Perajin', screen: '/karya/jaitke.webp', href: '/portfolio/jaitke' },
  { id: 'kuliner', at: 38, wide: 46, name: 'Kuliner', screen: '/contoh/model-w-1.webp', href: '/model/w-1' },
  { id: 'tukang', at: 50, wide: 50, name: 'Jasa', screen: '/contoh/model-w-2.webp', href: '/model/w-2' },
];

/** Five doors onto real workplaces. On a laptop the pointer opens them. Where there is no pointer, scrolling opens them one after another, and back again. */
export function Doors() {
  const [open, setOpen] = useState(0);
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const touch = matchMedia('(hover: none), (max-width: 820px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, last = 0;
    const look = () => {
      frame = 0;
      if (!touch.matches || calm.matches) return;
      const box = row.current!.getBoundingClientRect(), high = window.innerHeight, top = box.top + window.scrollY;
      // From the moment the row stands in view until its last door is halfway up the screen.
      const from = Math.max(0, top - high * 0.55), to = Math.max(from + 200, top + box.height - high * 0.5);
      const next = Math.min(DOORS.length - 1, Math.max(0, Math.floor(((window.scrollY - from) / (to - from)) * DOORS.length)));
      // Only a new step moves the doors, so a tapped door stays open until then.
      if (next !== last) { last = next; setOpen(next); }
    };
    const wake = () => { frame ||= requestAnimationFrame(look); };
    wake();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', wake); window.removeEventListener('resize', wake); };
  }, []);
  return (
    <ul className="doors-row" ref={row}>
      {DOORS.map((door, index) => (
        <li key={door.id} className={open === index ? 'is-open' : undefined} style={{ '--at': door.at, '--wide': door.wide, '--at-x': `${door.at}%` } as CSSProperties} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOpen(index); }}>
          <Link href={door.href} onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setOpen(index); }} onClick={(event) => { if (open !== index) { event.preventDefault(); setOpen(index); } }}>
            <img className="door-photo" src={`/foto/pintu-${door.id}.webp`} alt="" width={1060} height={552} fetchPriority={index === 0 ? 'high' : undefined} decoding="async" />
            <img className="door-screen" src={small(door.screen)} alt="" width={480} height={300} decoding="async" />
            <span className="door-name"><strong>{door.name}</strong></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
