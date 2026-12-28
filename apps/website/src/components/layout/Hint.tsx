'use client';

import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react';

/** A round question mark that keeps a short explanation out of sight. Opens on hover, tap or Enter. */
export function Hint({ children }: { children: ReactNode }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const pinned = useRef(false);
  const from = useRef(0);
  const place = () => {
    const mark = button.current?.getBoundingClientRect(); const bubble = box.current;
    if (!mark || !bubble) return;
    const { offsetWidth: width, offsetHeight: height } = bubble;
    const middle = mark.left + mark.width / 2;
    const left = Math.min(Math.max(12, middle - width / 2), document.documentElement.clientWidth - width - 12);
    const above = mark.top - height - 12;
    const under = mark.bottom + 12;
    const below = under + height < window.innerHeight || above < 0;
    bubble.style.left = `${left}px`;
    bubble.style.top = `${below ? under : above}px`;
    bubble.style.setProperty('--tip', `${middle - left}px`);
    bubble.dataset.side = below ? 'below' : 'above';
  };
  const close = () => { if (box.current?.matches(':popover-open')) box.current.hidePopover(); };
  // A small shift of the page is not a reason to close.
  const moved = useRef(() => { if (Math.abs(window.scrollY - from.current) > 60) { window.removeEventListener('scroll', moved.current); if (box.current?.matches(':popover-open')) box.current.hidePopover(); } else place(); });
  useEffect(() => { const stop = moved.current; return () => window.removeEventListener('scroll', stop); }, []);
  const point = (event: PointerEvent, on: boolean) => {
    if (event.pointerType !== 'mouse') return;
    if (!on) { if (!pinned.current) close(); } else if (!box.current?.matches(':popover-open')) box.current?.showPopover();
  };
  return (
    <>
      <button ref={button} type="button" className="hint" popoverTarget={id} popoverTargetAction="show" aria-label="Penjelasan" aria-describedby={id} onClick={() => { pinned.current = true; }} onPointerEnter={(event) => point(event, true)} onPointerLeave={(event) => point(event, false)}>?</button>
      <span ref={box} id={id} popover="auto" className="hint-box" onToggle={(event) => {
        if (event.newState === 'open') { from.current = window.scrollY; place(); window.addEventListener('scroll', moved.current, { passive: true }); } else { pinned.current = false; window.removeEventListener('scroll', moved.current); }
      }}>{children}</span>
    </>
  );
}
