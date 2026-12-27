import type { ReactNode } from 'react';

/** Small flat drawings made for the examples. One light direction, navy for the dark parts. */
const NAVY = '#0B1220';
const ART: Record<string, ReactNode> = {
  semen: <><path fill="#C9CFD8" d="M28 20h64l6 14-4 66a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6l-4-66z" /><path fill="#AEB6C2" d="M28 20h64l6 14H22z" /><path fill={NAVY} d="M34 52h52v30H34z" /><path fill="#A3FF3F" d="M60 57l13 20H47z" /></>,
  paku: <><g fill="#8D98A8"><path d="M34 30l10-6 34 62-2 10-8-5z" /><path d="M74 26l11 4-18 60-7 7-4-9z" /></g><path fill={NAVY} d="M26 33l22-13 4 6-22 13zM68 20l24 8-3 7-23-8z" /><circle cx="36" cy="92" r="8" fill="#8D98A8" /><circle cx="36" cy="92" r="3.5" fill={NAVY} /></>,
  cat: <><path fill="none" stroke={NAVY} strokeWidth="4" d="M30 46c2-38 58-38 60 0" /><path fill="#F4F5F7" d="M28 42h64v54a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8z" /><path fill="#F0643C" d="M28 58h64v28H28z" /><ellipse cx="60" cy="42" rx="32" ry="9" fill="#F0643C" /><path fill="#F0643C" d="M42 44h11v18a5.5 5.5 0 0 1-11 0z" /><ellipse cx="60" cy="41" rx="24" ry="5.5" fill="#FF8A63" /></>,
  kuas: <><path fill="#C98A4B" d="M54 14h12l4 34H50z" /><circle cx="60" cy="21" r="3" fill={NAVY} /><path fill={NAVY} d="M36 48h48v16H36z" /><path fill="#E8C48D" d="M36 64h48l-4 38c-6 5-10-2-14 2s-10 2-14-1-8 3-12-2z" /></>,
  pipa: <><path fill="#7FB4E8" d="M18 70l64-46 14 20-64 46z" /><path fill="#A8D0F5" d="M18 70l64-46 5 7-64 46z" /><ellipse cx="25" cy="80" rx="9" ry="13" transform="rotate(-36 25 80)" fill="#5A93CC" /><ellipse cx="25" cy="80" rx="5" ry="8.5" transform="rotate(-36 25 80)" fill={NAVY} /></>,
  palu: <><path fill="#C98A4B" d="M55 44h12l3 60a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5z" /><path fill={NAVY} d="M30 24h44c10 0 16 6 20 16l-16-3v9H30z" /><path fill="#5B677A" d="M22 22h12v26H22z" /></>,
  nasi: <><ellipse cx="60" cy="96" rx="40" ry="7" fill="#0002" /><path fill="#fff" d="M30 60c0-32 60-32 60 0z" /><circle cx="50" cy="46" r="4" fill="#F0643C" /><circle cx="68" cy="42" r="4" fill="#3E9B4F" /><circle cx="60" cy="52" r="3.5" fill="#F2B632" /><path fill={NAVY} d="M20 60h80c0 22-16 36-40 36S20 82 20 60z" /><path fill="#A3FF3F" d="M22 68h76l-2 7H24z" /></>,
  anyam: <><path fill="none" stroke="#8A5A2B" strokeWidth="6" d="M34 56c0-46 52-46 52 0" /><path fill="#D9A05B" d="M22 54h76l-9 46a6 6 0 0 1-6 5H37a6 6 0 0 1-6-5z" /><g stroke="#A86F34" strokeWidth="4"><path d="M25 68h70M28 82h64M31 95h58" /><path d="M42 54l4 50M60 54v50M78 54l-4 50" strokeDasharray="9 7" /></g></>,
  servis: <><path fill="#5B677A" d="M80 20a22 22 0 0 0-27 28L24 77a9 9 0 0 0 0 13l6 6a9 9 0 0 0 13 0l29-29a22 22 0 0 0 28-27L86 54l-14-4-4-14z" /><circle cx="34" cy="86" r="5" fill="#fff" /></>,
  tas: <><path fill="none" stroke="#7A4A22" strokeWidth="5" d="M44 48c0-30 32-30 32 0" /><path fill="#E0AD6A" d="M26 46h68l5 50a7 7 0 0 1-7 8H28a7 7 0 0 1-7-8z" /><path stroke="#B9803F" strokeWidth="4" d="M25 60h70M23 76h74M22 91h76" /><circle cx="60" cy="68" r="6" fill={NAVY} /></>,
  tikar: <><path fill="#C9D9A8" d="M18 38h72v56H18z" /><path stroke="#8DA35E" strokeWidth="4" d="M30 38v56M44 38v56M58 38v56M72 38v56" /><rect x="84" y="32" width="18" height="68" rx="9" fill="#A9BE7C" /><circle cx="93" cy="41" r="4" fill={NAVY} /></>,
  topi: <><ellipse cx="60" cy="80" rx="46" ry="13" fill="#D9A05B" /><path fill="#EBC182" d="M34 78c0-54 52-54 52 0-14 7-38 7-52 0z" /><path fill={NAVY} d="M34 70c14 7 38 7 52 0v9c-14 7-38 7-52 0z" /></>,
};
export function Art({ name, className }: { name: string; className?: string }) {
  return <svg className={className} viewBox="0 0 120 120" aria-hidden="true">{ART[name]}</svg>;
}
