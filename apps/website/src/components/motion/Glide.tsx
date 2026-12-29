'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';

const FLOW = 'cubic-bezier(.3,.8,.3,1)';

/**
 * One lime drop behind a row or a column of choices. It flows to the choice the pointer is on, then to the one just clicked,
 * and otherwise to the chosen one. Only transform moves, so it stays smooth while the browser is busy building the next page.
 */
export function useGlide(box: RefObject<HTMLElement | null>, items: string, chosen: string, key: unknown) {
  const drop = useRef<HTMLSpanElement>(null);
  const under = useRef<HTMLElement | null>(null);
  const clicked = useRef<HTMLElement | null>(null);

  const settle = useCallback((instant = false) => {
    const span = drop.current;
    const holder = box.current;
    if (!span || !holder) return;
    const target = under.current ?? clicked.current ?? holder.querySelector<HTMLElement>(chosen);
    if (!target) { span.classList.remove('is-shown'); return; }
    // Layout positions, not the ones on screen: the items may still be sliding in.
    const to = { x: target.offsetLeft, y: target.offsetTop, w: target.offsetWidth, h: target.offsetHeight };
    const old = span.dataset.at?.split(' ').map(Number);
    if (old && old[0] === to.x && old[1] === to.y && old[2] === to.w && old[3] === to.h && span.classList.contains('is-shown')) return;
    // Where it is right now, also halfway through a move, so a quick change of mind never jumps.
    const now = span.getBoundingClientRect(), base = holder.getBoundingClientRect();
    const from = { x: now.left - base.left, y: now.top - base.top, w: now.width, h: now.height };
    const flows = !instant && span.classList.contains('is-shown') && now.width > 0;
    span.getAnimations().forEach((animation) => { if (!(animation instanceof CSSTransition)) animation.cancel(); });
    span.dataset.at = `${to.x} ${to.y} ${to.w} ${to.h}`;
    Object.assign(span.style, { width: `${to.w}px`, height: `${to.h}px`, transform: `translate(${to.x}px,${to.y}px)` });
    span.classList.add('is-shown');
    if (!flows || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const place = (x: number, y: number, w: number, h: number) => `translate(${x}px,${y}px) scale(${w / to.w},${h / to.h})`;
    // Halfway the front edge has nearly arrived and the back edge has only just left: the drop stretches like water.
    const between = (start: number, size: number, end: number, endSize: number) => {
      const forward = end >= start;
      const low = start + (end - start) * (forward ? 0.4 : 0.9);
      const high = start + size + (end + endSize - start - size) * (forward ? 0.9 : 0.4);
      return [low, high - low] as const;
    };
    const [x, w] = between(from.x, from.w, to.x, to.w), [y, h] = between(from.y, from.h, to.y, to.h);
    span.animate([{ transform: place(from.x, from.y, from.w, from.h), easing: 'ease-out' }, { transform: place(x, y, w, h), offset: 0.38, easing: FLOW }, { transform: place(to.x, to.y, to.w, to.h) }], { duration: 340 });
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
    const size = new ResizeObserver(() => settle(true));
    size.observe(holder);
    holder.addEventListener('pointerover', over);
    holder.addEventListener('pointerleave', leave);
    holder.addEventListener('click', click);
    return () => { clearTimeout(patience); size.disconnect(); holder.removeEventListener('pointerover', over); holder.removeEventListener('pointerleave', leave); holder.removeEventListener('click', click); };
  }, [box, items, settle]);

  return <span ref={drop} className="glide" aria-hidden="true" />;
}
