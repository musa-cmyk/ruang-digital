import Link from 'next/link';
import { ReviewIcon } from '@/components/home/ReviewIcon';
import { SITE } from '@/lib/site';

const ICONS = [
  { href: SITE.instagram, label: 'Instagram Ruang Digital', path: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><path d="M17.4 6.6h.01" /></> },
  { href: SITE.tiktok, label: 'TikTok Ruang Digital', path: <path d="M13.5 3v12.2a4.3 4.3 0 1 1-4.3-4.3M13.5 3c.4 3.200 2.600 5.300 5.800 5.600" /> },
  { href: SITE.lynk, label: 'Lynk.id', path: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V7a3 3 0 0 1 6 0v1" /></> },
];

export function SocialIcons() {
  return (
    <div className="socials">
      {ICONS.map((icon) => (
        <a key={icon.href} className="water" href={icon.href} target="_blank" rel="noopener noreferrer" aria-label={icon.label} title={icon.label}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon.path}</svg>
        </a>
      ))}
      <Link className="water" href="/ulasan" aria-label="Beri ulasan" title="Beri ulasan"><ReviewIcon /></Link>
    </div>
  );
}
