'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ROBOT_KEY } from '@/lib/site';

interface Turnstile {
  render(box: HTMLElement, options: Record<string, unknown>): string | undefined;
  reset(widget: string): void;
  remove(widget: string): void;
}
declare global { interface Window { turnstile?: Turnstile } }

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** How long a visitor waits for a check that says nothing. After this the form goes out without it. */
const PATIENCE = 8_000;
/** How long when there is a box to tick. */
const ASKED = 90_000;
let loading: Promise<Turnstile> | null = null;

function load(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return (loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT; script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('empty')));
    // A later form on the same visit may try again.
    script.onerror = () => { script.remove(); loading = null; reject(new Error('blocked')); };
    document.head.append(script);
  }));
}

export interface Robot {
  /** Goes just above the button. Empty for nearly everybody; a box to tick appears only when Cloudflare is in doubt. */
  box: ReactNode;
  /** One answer for one form, or null when the check did not work. The server lets a few of those in. */
  take(): Promise<string | null>;
  /** Sends a form with a fresh answer, and once more when that answer turned out to be used up. */
  send(path: string, body: object): Promise<Response>;
}

/** Cloudflare Turnstile for one form. Starts when the form appears, so the answer is usually there before anyone presses the button. */
export function useRobot(on = true): Robot {
  const live = useRef<{ widget: string | null; answer: string | null; used: boolean; broken: boolean; asking: boolean; tell: (() => void) | null }>({ widget: null, answer: null, used: false, broken: false, asking: false, tell: null });
  const [asking, setAsking] = useState(false);

  // Starts again whenever the form comes back on the page, for example after "Kirim yang lain".
  const place = useCallback((box: HTMLDivElement | null) => {
    if (!box) return;
    const now = live.current;
    let gone = false;
    const doubt = (value: boolean) => { now.asking = value; setAsking(value); now.tell?.(); };
    const broken = () => { now.broken = true; now.answer = null; doubt(false); return true; };
    Object.assign(now, { widget: null, answer: null, used: false, broken: false, asking: false });
    load().then((turnstile) => {
      if (gone) return;
      now.widget = turnstile.render(box, {
        sitekey: ROBOT_KEY, appearance: 'interaction-only', size: 'flexible', theme: 'light', language: 'id', 'response-field': false,
        callback: (answer: string) => { now.answer = answer; now.broken = false; doubt(false); },
        'expired-callback': () => { now.answer = null; },
        'error-callback': broken, 'unsupported-callback': broken,
        'before-interactive-callback': () => doubt(true), 'after-interactive-callback': () => doubt(false),
      }) ?? null;
      if (!now.widget) broken();
    }).catch(() => { if (!gone) broken(); });
    return () => { gone = true; if (now.widget) try { window.turnstile?.remove(now.widget); } catch { /* already gone */ } now.widget = null; now.tell?.(); };
  }, []);

  const take = useCallback(async () => {
    const now = live.current;
    if (!on) return null;
    if (now.used && now.widget) { now.used = false; now.broken = false; try { window.turnstile?.reset(now.widget); } catch { now.broken = true; } }
    const began = Date.now();
    while (!now.answer && !now.broken && Date.now() - began < (now.asking ? ASKED : PATIENCE)) {
      await new Promise<void>((resolve) => { const wait = setTimeout(resolve, 500); now.tell = () => { clearTimeout(wait); resolve(); }; });
      now.tell = null;
    }
    const answer = now.answer;
    now.answer = null; now.used = true;
    return answer;
  }, [on]);

  const send = useCallback(async (path: string, body: object) => {
    for (let turn = 0; ; turn += 1) {
      const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, robot: await take() }) });
      if (turn === 0 && response.status === 403 && ((await response.clone().json().catch(() => null)) as { robot?: boolean } | null)?.robot) continue;
      return response;
    }
  }, [take]);

  return { take, send, box: on && <div className={asking ? 'robot is-asking' : 'robot'}>{asking && <p role="status">Centang kotak ini dulu. Setelah itu kirimannya jalan sendiri.</p>}<div ref={place} /></div> };
}
