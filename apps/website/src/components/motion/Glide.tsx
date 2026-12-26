'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';

/**
 * One lime drop behind a row or a column of choices. It flows to the choice the pointer is on and back to the chosen one.
 * The leading edge moves faster than the trailing one, so the drop stretches like water.
 */
export function useGlide(box: RefObject<HTMLElement | null>, items: string, chosen: string, key: unknown) {
  const drop = useRef<HTMLSpanElement>(null);
  const move = useCallback((target: HTMLElement | null) => {
    const span = drop.current;
    const holder = box.current;
    if (!span || !holder) return;
    if (!target) { span.classList.remove('is-shown'); return; }
    // Layout positions, not the ones on screen: the items may still be sliding in.
    const left = target.offsetLeft;
    const top = target.offsetTop;
    const before = { left: parseFloat(span.style.getPropertyValue('--l')) || 0, top: parseFloat(span.style.getPropertyValue('--t')) || 0 };
    const shown = span.classList.contains('is-shown');
    // Nothing to flow from: appear in place.
    if (!shown) span.style.transitionDuration = '0s';
    span.dataset.x = left >= before.left ? 'right' : 'left';
    span.dataset.y = top >= before.top ? 'down' : 'up';
    span.style.setProperty('--l', `${left}px`);
    span.style.setProperty('--t', `${top}px`);
    span.style.setProperty('--r', `${holder.clientWidth - left - target.offsetWidth}px`);
    span.style.setProperty('--b', `${holder.clientHeight - top - target.offsetHeight}px`);
    if (!shown) { void span.offsetWidth; span.style.transitionDuration = ''; span.classList.add('is-shown'); }
  }, [box]);

  useEffect(() => {
    const holder = box.current;
    if (!holder) return;
    const home = () => move(holder.querySelector<HTMLElement>(chosen));
    const over = (event: PointerEvent) => {
      const item = (event.target as Element).closest<HTMLElement>(items);
      if (event.pointerType === 'mouse' && item) move(item);
    };
    home();
    const size = new ResizeObserver(home);
    size.observe(holder);
    holder.addEventListener('pointerover', over);
    holder.addEventListener('pointerleave', home);
    return () => { size.disconnect(); holder.removeEventListener('pointerover', over); holder.removeEventListener('pointerleave', home); };
  }, [box, items, chosen, key, move]);

  return <span ref={drop} className="glide" aria-hidden="true" />;
}
