'use client';

import { small } from '@/lib/small';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';

const DOORS = [
  { id: 'warung', at: 50, wide: 50, name: 'Warung dan toko', text: 'Kasir dan stok', screen: '/karya/tb-putra-sr.webp', href: '/portfolio/tb-putra-sr' },
  { id: 'sekolah', at: 56, wide: 52, name: 'Sekolah', text: 'Nilai dan bacaan siswa', screen: '/karya/iqraapp.webp', href: '/portfolio/iqraapp' },
  { id: 'batik', at: 71, wide: 58, name: 'Perajin', text: 'Etalase yang bisa dibagikan', screen: '/karya/jaitke.webp', href: '/portfolio/jaitke' },
  { id: 'kuliner', at: 38, wide: 46, name: 'Kuliner', text: 'Menu dan cara pesan', screen: '/contoh/model-w-1.webp', href: '/model/w-1' },
  { id: 'tukang', at: 50, wide: 50, name: 'Jasa', text: 'Situs supaya mudah dipanggil', screen: '/contoh/model-w-2.webp', href: '/model/w-2' },
];

/** Five doors onto real workplaces. The first stands open; pointing at another opens that one. */
export function Doors() {
  const [open, setOpen] = useState(0);
  return (
    <ul className="doors-row">
      {DOORS.map((door, index) => (
        <li key={door.id} className={open === index ? 'is-open' : undefined} style={{ '--at': door.at, '--wide': door.wide, '--at-x': `${door.at}%` } as CSSProperties} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOpen(index); }}>
          <Link href={door.href} onFocus={() => setOpen(index)} onClick={(event) => { if (open !== index) { event.preventDefault(); setOpen(index); } }}>
            <img className="door-photo" src={`/foto/pintu-${door.id}.webp`} alt="" width={1060} height={552} fetchPriority={index === 0 ? 'high' : undefined} decoding="async" />
            <img className="door-screen" src={small(door.screen)} alt="" width={480} height={300} decoding="async" />
            <span className="door-name"><strong>{door.name}</strong><span>{door.text}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
