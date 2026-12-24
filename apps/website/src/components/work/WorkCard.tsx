'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SERVICES } from '@/lib/services';
import type { Work } from '@/lib/portfolio';
import { useAutoplay } from './useAutoplay';

/** Frame of 16:10. A taller picture scrolls through the whole page by itself. */
const FRAME = 10 / 16;

export function WorkCard({ work }: { work: Work }) {
  const { ref, wanted, setWanted, playing } = useAutoplay<HTMLDivElement>();
  const [ratio, setRatio] = useState(0);
  const tall = ratio > FRAME * 1.15;
  const measure = (image: HTMLImageElement | null) => { if (image?.naturalWidth) setRatio(image.naturalHeight / image.naturalWidth); };
  return (
    <article className="work" id={work.slug}>
      <div ref={ref} className="work-frame">
        {/* The picture was resized and compressed when it was uploaded. */}
        <img ref={measure} src={work.image} alt={`Tampilan ${work.title}`} loading="lazy" decoding="async" onLoad={(event) => measure(event.currentTarget)}
          className={tall ? 'is-tall' : ''} style={tall ? { animationDuration: `${Math.min(40, 8 + ratio * 5)}s`, animationPlayState: playing ? 'running' : 'paused' } : undefined} />
        {tall && <button type="button" className="play-button" onClick={() => setWanted(!wanted)} aria-label={`${wanted ? 'Jeda' : 'Putar'} tampilan ${work.title}`}>{wanted ? 'Jeda' : 'Putar'}</button>}
      </div>
      <h3>{work.title}</h3>
      <p className="work-kind">{work.category === 'android' ? 'Aplikasi Android' : SERVICES.find((service) => service.id === work.category)?.title}</p>
      <p>{work.summary}</p>
      <div className="work-links">
        <Link href={`/request?karya=${work.slug}&layanan=${work.category === 'android' ? 'lainnya' : work.category}`}>Minta yang seperti ini</Link>
        {work.live_url && <a href={work.live_url} target="_blank" rel="noopener noreferrer">{work.category === 'android' ? 'Unduh aplikasinya' : 'Buka karyanya'}</a>}
      </div>
    </article>
  );
}
