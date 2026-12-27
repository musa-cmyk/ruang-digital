'use client';

import { useEffect, useReducer } from 'react';

/**
 * The React inside Next 15.5 can lose the signal that new page data has arrived (react/react#37805). The save or menu click
 * then succeeds, but the old screen stays until anything else updates. After each click or submit this does that tiny update
 * for a while. Remove it once Next bundles React 19.3 or newer.
 */
export function RedrawPulse() {
  const [, beat] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined, until = 0;
    const wake = () => {
      until = Date.now() + 12000;
      timer ??= setInterval(() => { beat(); if (Date.now() > until) { clearInterval(timer); timer = undefined; } }, 300);
    };
    const events = ['click', 'submit', 'popstate'] as const;
    events.forEach((name) => window.addEventListener(name, wake, true));
    return () => { clearInterval(timer); events.forEach((name) => window.removeEventListener(name, wake, true)); };
  }, []);
  return null;
}
