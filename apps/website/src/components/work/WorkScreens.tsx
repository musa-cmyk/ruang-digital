'use client';

import { useState } from 'react';
import type { Work } from '@/lib/portfolio';
import { useAutoplay } from './useAutoplay';

/** The laptop screen of 16:10, and the phone in front of it when there is one. */
const LAPTOP = 10 / 16, PHONE = 19 / 9;

/** Pictures taller than their frame scroll through the whole page by themselves, and stand still under a pointer or a finger. */
export function WorkScreens({ work, eager }: { work: Work; eager?: boolean }) {
  const { ref, playing } = useAutoplay<HTMLDivElement>();
  return (
    <div ref={ref} className={work.phone ? 'work-screens has-phone' : 'work-screens'}>
      <div className="work-frame"><Screen src={work.image} alt={`Tampilan ${work.title}${work.phone ? ' di laptop' : ''}`} frame={LAPTOP} playing={playing} eager={eager} /></div>
      {work.phone && <div className="work-phone"><Screen src={work.phone} alt={`Tampilan ${work.title} di HP`} frame={PHONE} playing={playing} eager={eager} /></div>}
    </div>
  );
}

function Screen({ src, alt, frame, playing, eager }: { src: string; alt: string; frame: number; playing: boolean; eager?: boolean }) {
  const [ratio, setRatio] = useState(0);
  const tall = ratio > frame * 1.15;
  const measure = (image: HTMLImageElement | null) => { if (image?.naturalWidth) setRatio(image.naturalHeight / image.naturalWidth); };
  return (
    // The picture was resized and compressed when it was uploaded.
    <img ref={measure} src={src} alt={alt} loading={eager ? undefined : 'lazy'} decoding="async" onLoad={(event) => measure(event.currentTarget)}
      className={tall ? 'is-tall' : ''} style={tall ? { animationDuration: `${Math.min(40, 8 + (ratio / frame) * 3)}s`, animationPlayState: playing ? 'running' : 'paused' } : undefined} />
  );
}
