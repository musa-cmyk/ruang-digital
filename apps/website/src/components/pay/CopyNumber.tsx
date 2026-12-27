'use client';

import { useState } from 'react';

/** Copies an account number, so nobody has to retype it in their banking or e-wallet app. */
export function CopyNumber({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setState('done'); } catch { setState('failed'); }
    setTimeout(() => setState('idle'), 2500);
  };
  return <button type="button" className="copy-number" onClick={copy} aria-label={label}><span aria-live="polite">{state === 'done' ? 'Tersalin' : state === 'failed' ? 'Salin manual' : 'Salin'}</span></button>;
}
