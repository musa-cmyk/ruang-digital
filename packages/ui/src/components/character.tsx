import type { ReactNode } from 'react';

/** Original characters drawn for Ruang Digital. The eyes carry a class so the website can make them blink. */
const INK = '#0B1220', LIME = '#A3FF3F', WHITE = '#fff';
interface Look { back: string; skin: string; shirt: string; behind?: ReactNode; front: ReactNode; neck?: ReactNode; ears?: false }

const LOOKS: Record<string, Look> = {
  pria: { back: LIME, skin: '#E0A878', shirt: INK, front: <path fill={INK} d="M28 42C25 22 38 15 50 16 65 16 71 27 68 42 66 35 63 32 60 30 50 34 38 33 34 30 31 33 29 36 28 42Z" /> },
  wanita: { back: '#FFD6C9', skin: '#EDBE94', shirt: LIME, behind: <path fill="#4A2A1E" d="M24 74C20 30 28 15 48 15S76 30 72 74Q48 82 24 74Z" />, front: <path fill="#4A2A1E" d="M29 44C27 24 38 17 50 18 63 18 69 28 67 44 63 38 58 33 54 28 47 35 37 38 29 44Z" /> },
  hijab: { back: '#CFE3FF', skin: '#E8B58A', shirt: '#2F6BDE', ears: false, behind: <path fill="#2F6BDE" d="M20 84C18 34 28 13 48 13S78 34 76 84Z" />, front: <path fill="#2F6BDE" fillRule="evenodd" d="M48 13C27 13 22 32 23 52 24 72 34 82 48 82S72 72 73 52C74 32 69 13 48 13ZM48 26C59 26 65 34 65 46S57 67 48 67 31 58 31 46 37 26 48 26Z" />, neck: <path fill="none" stroke="#1E4FB0" strokeWidth="2.4" strokeLinecap="round" d="M32 72C42 82 58 82 68 68" /> },
  peci: { back: '#DDE3EA', skin: '#C98F5F', shirt: '#4C74A8', front: <><path fill="#3A2418" d="M29 42 30 31H66L67 42 64 34H32Z" /><path fill={INK} d="M29 33 32 14Q48 9 64 14L67 33Q48 28 29 33Z" /></>, neck: <path fill="none" stroke="#2F5488" strokeWidth="2.4" strokeLinecap="round" d="M40 72 48 80 56 72M48 80V94" /> },
  kacamata: { back: '#FFE58A', skin: '#D79B6A', shirt: '#1F8A70', front: <><path fill={INK} d="M28 40C24 26 34 12 48 15 60 10 72 22 68 40L64 31Q48 35 32 31Z" /><g fill={WHITE} fillOpacity=".35" stroke={INK} strokeWidth="2.6"><circle cx="40" cy="46" r="7.6" /><circle cx="56" cy="46" r="7.6" /></g><path stroke={INK} strokeWidth="2.6" d="M47 45h2M32.5 44 29 42M63.5 44 67 42" /></> },
  topi: { back: INK, skin: '#E0A878', shirt: '#E8543F', front: <><path fill="#3A2418" d="M29 44 29 32H67L67 44 64 36H32Z" /><path fill={LIME} d="M28 34C28 20 36 13 48 13S68 20 68 34Z" /><path fill="#7FD61F" d="M27 33Q52 26 79 35 80 39 76 39 52 32 28 37Z" /></> },
};

export function Character({ id, className }: { id: string; className?: string }) {
  const look = LOOKS[id] ?? LOOKS.pria!;
  return (
    <svg className={className} viewBox="0 0 96 96" aria-hidden="true" style={{ borderRadius: '50%', overflow: 'hidden', display: 'block' }}>
      <rect width="96" height="96" fill={look.back} />
      {look.behind}
      <path fill={look.shirt} d="M12 98C12 78 28 71 48 71S84 78 84 98Z" />
      <path fill={look.skin} d="M40 60H56V72Q48 80 40 72Z" />
      {look.ears !== false && <><circle cx="30" cy="47" r="4.5" fill={look.skin} /><circle cx="66" cy="47" r="4.5" fill={look.skin} /></>}
      <ellipse cx="48" cy="45" rx="18.5" ry="21.5" fill={look.skin} />
      <g className="character-eyes" fill={INK}><circle cx="40.5" cy="46" r="2.3" /><circle cx="55.5" cy="46" r="2.3" /></g>
      <path fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" d="M41.5 55.500Q48 61 54.5 55.5" />
      {look.front}
      {look.neck}
    </svg>
  );
}
