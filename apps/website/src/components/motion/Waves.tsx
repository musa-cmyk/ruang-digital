'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';

const STEP = 90;
interface Ring { id: number; x: number; y: number; big: boolean }

/** The lime panel as calm water. The waves and rings are plain CSS that only moves and scales, and they stand still while out of sight. */
export function Waves({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef({ x: -999, y: -999, id: 0 });
  const [rings, setRings] = useState<Ring[]>([]);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => entry!.target.classList.toggle('is-seen', entry!.isIntersecting));
    watcher.observe(box.current!);
    return () => watcher.disconnect();
  }, []);
  const touch = (event: PointerEvent, big: boolean) => {
    const edge = box.current!.getBoundingClientRect();
    const x = event.clientX - edge.left, y = event.clientY - edge.top;
    if (!big && Math.hypot(x - last.current.x, y - last.current.y) < STEP) return;
    last.current = { x, y, id: last.current.id + 1 };
    setRings((now) => [...now.slice(-5), { ...last.current, big }]);
  };
  return (
    <div ref={box} className="closing" onPointerMove={(event) => { if (event.pointerType === 'mouse') touch(event, false); }} onPointerDown={(event) => touch(event, true)}>
      <div className="waves" aria-hidden="true">
        {rings.map((ring) => <b key={ring.id} className={ring.big ? 'is-big' : undefined} style={{ left: ring.x, top: ring.y }} onAnimationEnd={() => setRings((now) => now.filter((item) => item.id !== ring.id))} />)}
        <i /><i /><i />
      </div>
      {children}
    </div>
  );
}
