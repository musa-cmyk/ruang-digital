'use client';

import { useEffect, useRef } from 'react';

const SCENES = [
  { photo: 'warung', title: 'Catatan warung rapi tanpa buku tulis' },
  { photo: 'sd', title: 'Rekap kelas jadi tanpa menghitung ulang' },
  { photo: 'batik', title: 'Hasil karyamu dilihat orang di mana saja' },
];

/** A door that grows to the whole screen while scrolling, then leads through three workplaces. The position is one number, --p from 0 to 1. */
export function Journey() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const box = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)));
      section.style.setProperty('--p', p.toFixed(4));
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(place); };
    place();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask); };
  }, []);
  return (
    <section className="journey" ref={ref} aria-label="Untuk siapa kami bekerja">
      <div className="journey-stage">
        <p className="journey-words" aria-hidden="true"><span>Buka</span><span>pintunya</span></p>
        {SCENES.map((scene, index) => (
          <figure key={scene.photo} className={`scene scene-${index + 1}`}>
            <img src={`/foto/${scene.photo}.webp`} alt="" width={1521} height={792} loading="lazy" decoding="async" />
            <figcaption><h2>{scene.title}</h2></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
