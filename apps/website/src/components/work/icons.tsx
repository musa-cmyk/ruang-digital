import type { ReactNode } from 'react';

const DRAWINGS = {
  story: <><path d="M12 7c-2-1.6-5-2-8.5-2v13c3.5 0 6.5.4 8.5 2 2-1.6 5-2 8.5-2V5C17 5 14 5.4 12 7z" /><path d="M12 7v13" /></>,
  open: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></>,
  download: <><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5" /><path d="M4 20h16" /></>,
  similar: <><rect x="8" y="8" width="12" height="12" rx="3" /><path d="M14 11.5v5M11.5 14h5" /><path d="M16 5a2 2 0 0 0-2-1H6a2 2 0 0 0-2 2v8a2 2 0 0 0 1 2" /></>,
  idea: <><path d="M9 17c0-2-3-3.5-3-7.2a6 6 0 0 1 12 0C18 13.5 15 15 15 17z" /><path d="M10 20.5h4" /></>,
  like: <><path d="M7.5 11 11 3.5c1.7 0 2.7 1.2 2.4 2.9L13 9.5h5.2a2 2 0 0 1 2 2.4l-1.3 6.5a2 2 0 0 1-2 1.6H7.5z" /><path d="M7.5 11H4v9h3.5" /></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof DRAWINGS;
export function Icon({ name, size = 21 }: { name: IconName; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{DRAWINGS[name]}</svg>;
}
