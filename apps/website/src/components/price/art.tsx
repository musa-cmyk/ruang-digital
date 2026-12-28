import type { ReactNode } from 'react';
import type { PriceArt } from '@ruang-digital/business';

/** Flat drawings for prices, terms and the order form. Navy lines, lime for the part that matters. */
const N = '#0B1220', L = '#A3FF3F', G = '#C3CAD5', S = '#E5E7EB';
/** A small page: bar, picture, lines and a button. */
const page = (x: number, y: number, w: number, h: number, inside: ReactNode = <><rect x={x + 10} y={y + 24} width={w - 20} height={h * 0.32} rx="4" fill={L} /><path d={`M${x + 10} ${y + h * 0.32 + 38}h${w - 34}M${x + 10} ${y + h * 0.32 + 50}h${w - 50}`} stroke={G} strokeWidth="5" strokeLinecap="round" /></>) => (
  <><rect x={x} y={y} width={w} height={h} rx="9" fill="#fff" stroke={N} strokeWidth="3" /><path d={`M${x} ${y + 15}h${w}`} stroke={N} strokeWidth="3" /><circle cx={x + 10} cy={y + 8} r="2.4" fill={N} /><circle cx={x + 18} cy={y + 8} r="2.4" fill={N} />{inside}</>
);

const PRICE: Record<PriceArt, ReactNode> = {
  one: <>{page(56, 10, 128, 124, <><rect x="68" y="35" width="104" height="38" rx="4" fill={L} /><circle cx="151" cy="54" r="10" fill={N} /><path d="M68 86h70M68 98h50" stroke={G} strokeWidth="6" strokeLinecap="round" /><rect x="68" y="110" width="44" height="14" rx="7" fill={N} /></>)}</>,
  five: <><g className="fan" style={{ '--r': '-20deg', '--x': '-58px' } as React.CSSProperties}>{page(82, 24, 76, 96, null)}</g><g className="fan" style={{ '--r': '20deg', '--x': '58px' } as React.CSSProperties}>{page(82, 24, 76, 96, null)}</g><g className="fan" style={{ '--r': '-10deg', '--x': '-30px' } as React.CSSProperties}>{page(80, 18, 80, 102, <rect x="90" y="42" width="60" height="26" rx="4" fill={S} />)}</g><g className="fan" style={{ '--r': '10deg', '--x': '30px' } as React.CSSProperties}>{page(80, 18, 80, 102, <rect x="90" y="42" width="60" height="26" rx="4" fill={S} />)}</g><g className="fan">{page(76, 12, 88, 114)}</g></>,
  plus: <>{page(70, 16, 84, 108)}<circle cx="156" cy="106" r="22" fill={N} /><path d="M156 96v20M146 106h20" stroke={L} strokeWidth="5" strokeLinecap="round" /></>,
  revise: <>{page(70, 16, 84, 108)}<g className="nudge"><path d="m122 104 44-44 14 14-44 44-19 5z" fill={L} stroke={N} strokeWidth="3" strokeLinejoin="round" /><path d="m156 70 14 14" stroke={N} strokeWidth="3" /></g></>,
  care: <>{page(66, 16, 84, 108)}<path d="M156 66c10 8 18 9 26 9 0 28-8 42-26 51-18-9-26-23-26-51 8 0 16-1 26-9z" fill={L} stroke={N} strokeWidth="3" strokeLinejoin="round" /><path d="m146 96 8 8 14-16" fill="none" stroke={N} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>,
  sheet: <><rect x="44" y="20" width="110" height="98" rx="9" fill="#fff" stroke={N} strokeWidth="3" /><path d="M44 42h110M44 61h110M44 80h110M44 99h110M80 20v98M117 20v98" stroke={N} strokeWidth="2.4" /><path fill={L} d="M81.500 43.500h34v16h-34zM118.500 62.500h34v16h-34z" /><g className="nudge"><rect x="138" y="44" width="54" height="90" rx="10" fill={N} /><rect x="144" y="54" width="42" height="68" rx="3" fill="#fff" /><path d="m150 68 4 4 7-8M150 86l4 4 7-8M150 104l4 4 7-8" fill="none" stroke="#3C8A00" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /><path d="M168 68h11M168 86h11M168 104h11" stroke={G} strokeWidth="4" strokeLinecap="round" /></g></>,
  app: <><rect x="40" y="14" width="160" height="102" rx="10" fill={N} /><rect x="48" y="22" width="144" height="86" rx="4" fill="#fff" /><path d="M96 116h48l6 16H90z" fill={N} /><g fill={S}><rect x="55" y="30" width="24" height="22" rx="4" /><rect x="84" y="30" width="24" height="22" rx="4" /><rect x="55" y="57" width="24" height="22" rx="4" /><rect x="84" y="57" width="24" height="22" rx="4" /><rect x="55" y="84" width="24" height="18" rx="4" /><rect x="84" y="84" width="24" height="18" rx="4" /></g><rect x="84" y="30" width="24" height="22" rx="4" fill={L} /><path d="M120 36h36M120 48h28M120 60h32" stroke={G} strokeWidth="5" strokeLinecap="round" /><path d="M170 36h13M170 48h13M170 60h13" stroke={N} strokeWidth="5" strokeLinecap="round" /><rect x="118" y="80" width="68" height="20" rx="10" fill={L} /></>,
  shop: <><path d="M52 60h136v66a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6z" fill="#fff" stroke={N} strokeWidth="3" /><path d="M46 56 58 18h124l12 38z" fill="#fff" stroke={N} strokeWidth="3" strokeLinejoin="round" /><path d="M74 18h22l-5 38H64zM118 18h24l6 38h-30z" fill={L} stroke={N} strokeWidth="3" strokeLinejoin="round" /><path d="M46 56h148c0 20-28 20-30 2-2 18-28 18-30 0-2 18-28 18-30 0-2 18-28 18-30 0-2 18-28 18-28-2z" fill={N} /><rect x="66" y="84" width="54" height="34" rx="4" fill={S} /><g className="nudge"><path d="M138 92h34l5 38h-44z" fill={N} /><path d="M146 92c0-18 18-18 18 0" fill="none" stroke={N} strokeWidth="4" /><path d="m148 110 5 5 9-10" fill="none" stroke={L} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></g></>,
};
export const PriceDrawing = ({ name }: { name: PriceArt }) => <svg className="price-art" viewBox={name === 'plus' || name === 'revise' || name === 'care' ? '62 10 128 120' : '0 0 240 144'} aria-hidden="true">{PRICE[name]}</svg>;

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

export const DOOR_DRAWINGS = {
  ask: <><path d="M20 22h84a12 12 0 0 1 12 12v36a12 12 0 0 1-12 12H58L38 98V82H20A12 12 0 0 1 8 70V34a12 12 0 0 1 12-12z" fill="#fff" stroke={N} strokeWidth="3.5" strokeLinejoin="round" /><path d="M50 44c0-14 24-14 24 0 0 9-12 9-12 18" fill="none" stroke={N} strokeWidth="6" strokeLinecap="round" /><circle cx="62" cy="72" r="3.800" fill={N} /><g className="nudge"><path d="M92 62h58a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10h-4v14l-18-14H92a10 10 0 0 1-10-10V72a10 10 0 0 1 10-10z" fill={N} /><g fill={L}><circle cx="104" cy="84" r="5" /><circle cx="121" cy="84" r="5" /><circle cx="138" cy="84" r="5" /></g></g></>,
  sure: <><rect x="28" y="14" width="84" height="106" rx="10" fill="#fff" stroke={N} strokeWidth="3.500" /><rect x="50" y="6" width="40" height="17" rx="7" fill={N} /><path d="m42 44 6 6 10-12M42 68l6 6 10-12M42 92l6 6 10-12" fill="none" stroke="#3C8A00" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M70 46h28M70 70h28M70 94h16" stroke={G} strokeWidth="6" strokeLinecap="round" /><g className="nudge"><path d="m96 102 44-44 14 14-44 44-19 5z" fill="#fff" stroke={N} strokeWidth="3.500" strokeLinejoin="round" /><path d="m130 68 14 14" stroke={N} strokeWidth="3.500" /></g></>,
};
export const DoorDrawing = ({ name }: { name: keyof typeof DOOR_DRAWINGS }) => <svg viewBox="0 0 168 126" aria-hidden="true">{DOOR_DRAWINGS[name]}</svg>;

const PICKS: Record<string, PriceArt> = { website: 'one', kasir: 'app', sekolah: 'sheet', template: 'five' };
export const PickDrawing = ({ service }: { service: string }) => (PICKS[service] ? <PriceDrawing name={PICKS[service]} /> : null);
