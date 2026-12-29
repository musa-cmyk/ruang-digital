'use client';

import { small } from '@/lib/small';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

const DOORS = [
  { id: 'warung', at: 50, wide: 50, name: 'Warung dan toko', text: 'Kasir dan stok', screen: '/karya/tb-putra-sr.webp', href: '/portfolio/tb-putra-sr' },
  { id: 'sekolah', at: 56, wide: 52, name: 'Sekolah', text: 'Nilai dan bacaan siswa', screen: '/karya/iqraapp.webp', href: '/portfolio/iqraapp' },
  { id: 'batik', at: 71, wide: 58, name: 'Perajin', text: 'Etalase yang bisa dibagikan', screen: '/karya/jaitke.webp', href: '/portfolio/jaitke' },
  { id: 'kuliner', at: 38, wide: 46, name: 'Kuliner', text: 'Menu dan cara pesan', screen: '/contoh/model-w-1.webp', href: '/model/w-1' },
  { id: 'tukang', at: 50, wide: 50, name: 'Jasa', text: 'Situs supaya mudah dipanggil', screen: '/contoh/model-w-2.webp', href: '/model/w-2' },
];

/** Five doors onto real workplaces. They swing open once, then take turns opening wide; pointing at one opens it. */
export function Doors() {
  const [open, setOpen] = useState(0);
  const [held, setHeld] = useState(false);
  const row = useRef<HTMLUListElement>(null);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry!.isIntersecting), { threshold: 0.3 });
    watcher.observe(row.current!);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (held || !seen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setOpen((now) => (now + 1) % DOORS.length), 3400);
    return () => clearInterval(timer);
  }, [held, seen]);
  return (
    <ul className="doors-row" ref={row} onPointerLeave={() => setHeld(false)}
      onPointerMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--look', String(((event.clientX - box.left) / box.width - 0.5).toFixed(3))); }}>
      {DOORS.map((door, index) => (
        <li key={door.id} className={open === index ? 'is-open' : undefined} style={{ '--n': index, '--at': door.at, '--wide': door.wide, '--at-x': `${door.at}%` } as CSSProperties} onPointerEnter={(event) => { if (event.pointerType === 'mouse') { setHeld(true); setOpen(index); } }}>
          <Link href={door.href} onFocus={() => { setHeld(true); setOpen(index); }} onBlur={() => setHeld(false)} onClick={(event) => { if (open !== index) { event.preventDefault(); setHeld(true); setOpen(index); } }}>
            <img className="door-photo" src={`/foto/pintu-${door.id}.webp`} alt="" width={1060} height={552} fetchPriority={index === 0 ? 'high' : undefined} decoding="async" />
            <img className="door-screen" src={small(door.screen)} alt="" width={480} height={300} decoding="async" />
            <span className="door-name"><strong>{door.name}</strong><span>{door.text}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
