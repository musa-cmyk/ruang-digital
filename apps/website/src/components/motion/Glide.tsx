'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';

/**
 * One lime mark behind a row or a column of choices: at the choice under the pointer, else the one just clicked, else the chosen one.
 */
export function useGlide(box: RefObject<HTMLElement | null>, items: string, chosen: string, key: unknown) {
  const drop = useRef<HTMLSpanElement>(null);
  const under = useRef<HTMLElement | null>(null);
  const clicked = useRef<HTMLElement | null>(null);

  const settle = useCallback(() => {
    const span = drop.current;
    const holder = box.current;
    if (!span || !holder) return;
    const target = under.current ?? clicked.current ?? holder.querySelector<HTMLElement>(chosen);
    if (!target) { span.classList.remove('is-shown'); return; }
    // Layout positions, not the ones on screen: the items may still be sliding in.
    const to = { x: target.offsetLeft, y: target.offsetTop, w: target.offsetWidth, h: target.offsetHeight };
    const old = span.dataset.at?.split(' ').map(Number);
    if (old && old[0] === to.x && old[1] === to.y && old[2] === to.w && old[3] === to.h && span.classList.contains('is-shown')) return;
    span.dataset.at = `${to.x} ${to.y} ${to.w} ${to.h}`;
    Object.assign(span.style, { width: `${to.w}px`, height: `${to.h}px`, transform: `translate(${to.x}px,${to.y}px)` });
    span.classList.add('is-shown');
  }, [box, chosen]);

  // A new page or choice: the click has been answered.
  useEffect(() => { clicked.current = null; settle(); }, [key, settle]);

  useEffect(() => {
    const holder = box.current;
    if (!holder) return;
    let patience: ReturnType<typeof setTimeout> | undefined;
    const item = (event: Event) => (event.target as Element).closest<HTMLElement>(items);
    const over = (event: PointerEvent) => { const found = item(event); if (event.pointerType === 'mouse' && found) { under.current = found; settle(); } };
    const leave = () => { under.current = null; settle(); };
    const click = (event: MouseEvent) => {
      const found = item(event);
      if (!found || event.metaKey || event.ctrlKey || event.shiftKey) return;
      clicked.current = found; settle();
      clearTimeout(patience);
      patience = setTimeout(() => { clicked.current = null; settle(); }, 4000);
    };
    const size = new ResizeObserver(() => settle());
    size.observe(holder);
    holder.addEventListener('pointerover', over);
    holder.addEventListener('pointerleave', leave);
    holder.addEventListener('click', click);
    return () => { clearTimeout(patience); size.disconnect(); holder.removeEventListener('pointerover', over); holder.removeEventListener('pointerleave', leave); holder.removeEventListener('click', click); };
  }, [box, items, settle]);

  return <span ref={drop} className="glide" aria-hidden="true" />;
}
