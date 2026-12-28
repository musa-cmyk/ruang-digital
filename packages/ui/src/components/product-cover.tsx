import type { ReactNode } from 'react';

/** Book-like covers for storefront products, drawn in code so a new product never needs a designer. */
export const COVER_ARTS = { tabel: 'Tabel', web: 'Halaman web', hp: 'Layar HP', hitung: 'Kalkulator', buku: 'Lembar tulisan' } as const;
export const COVER_COLORS = { hijau: 'Hijau', jingga: 'Jingga', lime: 'Lime', navy: 'Navy', biru: 'Biru' } as const;
export type CoverArt = keyof typeof COVER_ARTS;
export type CoverColor = keyof typeof COVER_COLORS;

const PAINT: Record<CoverColor, { face: string; spine: string; ink: string }> = {
  hijau: { face: '#15703C', spine: '#0D4A28', ink: '#fff' },
  jingga: { face: '#FFD9C7', spine: '#B8401F', ink: '#4A1A0D' },
  lime: { face: '#A3FF3F', spine: '#6FBF1C', ink: '#0B1220' },
  navy: { face: '#1C2A44', spine: '#05080F', ink: '#fff' },
  biru: { face: '#CFE3FA', spine: '#2F6FB5', ink: '#0F2C4D' },
};
const keys = [[0, 42], [44, 42], [88, 42], [0, 90], [44, 90], [88, 90]] as const;
const ART: Record<CoverArt, ReactNode> = {
  tabel: <><rect width="170" height="130" rx="10" fill="#fff" /><path d="M0 26V10A10 10 0 0 1 10 0h150a10 10 0 0 1 10 10v16z" fill="#A3FF3F" /><path d="M0 52h170M0 78h170M0 104h170M52 26v104M92 26v104M132 26v104" stroke="#D3DAE4" strokeWidth="2" />
    <g fill="#33415A"><rect x="10" y="35" width="32" height="7" rx="3" /><rect x="10" y="61" width="26" height="7" rx="3" /><rect x="10" y="87" width="30" height="7" rx="3" /><rect x="10" y="113" width="22" height="7" rx="3" /></g><g fill="#F2B632"><rect x="62" y="34" width="20" height="9" rx="4" /><rect x="102" y="60" width="20" height="9" rx="4" /><rect x="142" y="86" width="20" height="9" rx="4" /></g></>,
  web: <><rect width="170" height="130" rx="10" fill="#fff" /><circle cx="12" cy="12" r="3" fill="#F0643C" /><circle cx="22" cy="12" r="3" fill="#F2B632" /><rect x="8" y="24" width="154" height="56" rx="7" fill="#F0643C" /><rect x="18" y="36" width="62" height="8" rx="4" fill="#fff" /><rect x="18" y="54" width="34" height="12" rx="6" fill="#fff" /><circle cx="132" cy="52" r="17" fill="#FFD9C7" /><g fill="#E9EEF5"><rect x="8" y="90" width="46" height="30" rx="6" /><rect x="62" y="90" width="46" height="30" rx="6" /><rect x="116" y="90" width="46" height="30" rx="6" /></g></>,
  hp: <><rect x="45" width="80" height="138" rx="15" fill="#0B1220" /><rect x="51" y="7" width="68" height="124" rx="9" fill="#fff" /><rect x="57" y="15" width="26" height="28" rx="5" fill="#DDECFB" /><rect x="87" y="15" width="26" height="28" rx="5" fill="#FFE3D8" /><rect x="57" y="48" width="26" height="28" rx="5" fill="#FBEBD0" /><rect x="87" y="48" width="26" height="28" rx="5" fill="#E3EDD3" /><rect x="57" y="84" width="48" height="17" rx="8" fill="#15703C" /><rect x="67" y="107" width="46" height="15" rx="7" fill="#E9EEF5" /></>,
  hitung: <><rect width="170" height="34" rx="9" fill="#A3FF3F" /><rect x="92" y="12" width="66" height="10" rx="5" fill="#0B1220" />{keys.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="38" height="40" rx="9" fill="#fff" fillOpacity=".3" stroke="#0B1220" strokeOpacity=".18" />)}<rect x="132" y="42" width="38" height="88" rx="9" fill="#F0643C" /><path d="M143 81h16M143 91h16" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>,
  buku: <><rect x="14" width="142" height="130" rx="8" fill="#fff" /><rect x="30" y="18" width="70" height="12" rx="6" fill="#33415A" /><g fill="#D3DAE4"><rect x="30" y="44" width="110" height="7" rx="3" /><rect x="30" y="60" width="96" height="7" rx="3" /><rect x="30" y="76" width="106" height="7" rx="3" /></g><rect x="30" y="98" width="16" height="16" rx="5" fill="#A3FF3F" stroke="#0B1220" strokeWidth="2" /><path d="M34 106l3 3 6-7" fill="none" stroke="#0B1220" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><rect x="54" y="102" width="70" height="8" rx="4" fill="#D3DAE4" /></>,
};

export function ProductCover({ name, art, color, picture, className, lazy }: { name: string; art: CoverArt; color: CoverColor; picture?: string | null; className?: string; lazy?: boolean }) {
  if (picture) return <div className={className} aria-hidden="true"><img src={picture} alt="" loading={lazy ? 'lazy' : undefined} width={856} height={1128} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '214 / 282', objectFit: 'cover', borderRadius: '2.5% 5% 5% 2.5% / 1.9% 3.8% 3.8% 1.9%' }} /></div>;
  const paint = PAINT[color];
  return (
    <div className={className} aria-hidden="true" style={{ containerType: 'inline-size', width: '100%' }}>
      <div style={{ display: 'flex', aspectRatio: '214 / 282' }}>
        <div style={{ width: '8.4%', background: paint.spine, borderRadius: '3cqw 0 0 3cqw' }} />
        <div style={{ display: 'flex', flex: 1, minWidth: 0, flexDirection: 'column', gap: '4cqw', padding: '9cqw 8.4cqw', borderRadius: '0 4.6cqw 4.6cqw 0', background: paint.face, color: paint.ink }}>
          <span style={{ display: '-webkit-box', overflow: 'hidden', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, paddingBottom: '1cqw', fontSize: '12.4cqw', fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1.05, overflowWrap: 'anywhere' }}>{name}</span>
          <svg viewBox={art === 'hp' ? '0 0 170 138' : '0 0 170 130'} style={{ display: 'block', width: '100%', marginTop: 'auto' }}>{ART[art]}</svg>
        </div>
      </div>
    </div>
  );
}
