import type { ReactNode } from 'react';

const L = '#A3FF3F';
/** In the order of TERMS. Drawn for the navy panel. */
const line = { fill: 'none', stroke: '#fff', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
export const TERM_DRAWINGS: ReactNode[] = [
  <><circle cx="40" cy="40" r="30" {...line} /><path d="M40 10a30 30 0 0 1 0 60z" fill={L} /></>,
  <><path d="M16 34a26 26 0 0 1 46-10M64 46a26 26 0 0 1-46 10" {...line} /><path d="M64 10v16H48M16 70V54h16" {...line} /><path d="M34 34c1-8 13-8 13 0 0 6-13 9-13 15h13" {...line} stroke={L} /></>,
  <><path d="M46 8 18 44h20l-4 28 28-38H42z" fill={L} /><path d="M6 24h12M2 40h10M6 56h12" {...line} /></>,
  <><path d="M40 8c10 8 18 9 26 9 0 30-8 45-26 55-18-10-26-25-26-55 8 0 16-1 26-9z" {...line} /><path d="m29 40 8 8 15-17" {...line} stroke={L} strokeWidth="6" /></>,
  <><path d="M22 18 8 32l14 14" {...line} /><path d="M10 32h38c30 0 30 36 4 36H34" {...line} /><circle cx="60" cy="16" r="11" fill={L} /></>,
  <><circle cx="40" cy="40" r="30" {...line} /><path d="M10 40h60M40 10c-22 18-22 42 0 60 22-18 22-42 0-60z" {...line} stroke={L} /></>,
];
