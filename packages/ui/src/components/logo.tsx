import { LOGO_DOOR, LOGO_DOT, LOGO_LEAF, LOGO_WORDS } from './logo-paths';

/** Official Ruang Digital logo, traced from the OWNER's artwork. The dark parts follow the text color. */
export function Logo({ className = 'logo' }: { className?: string }) {
  return (
    <svg className={className} viewBox="150 429 980 429" role="img" aria-label="Ruang Digital">
      <path fill="currentColor" d={LOGO_DOOR} />
      <path fill="#A8F843" d={LOGO_LEAF} />
      <path fill="currentColor" fillRule="evenodd" d={LOGO_WORDS} />
      <circle fill="#A8F843" cx={LOGO_DOT.x} cy={LOGO_DOT.y} r={LOGO_DOT.r} />
    </svg>
  );
}

/** Only the door symbol, for narrow spaces. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="150 429 337 429" role="img" aria-label="Ruang Digital">
      <path fill="currentColor" d={LOGO_DOOR} />
      <path fill="#A8F843" d={LOGO_LEAF} />
    </svg>
  );
}
