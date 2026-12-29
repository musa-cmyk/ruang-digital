import Link from 'next/link';
import { SITE, whatsappLink } from '@/lib/site';
import { Sign } from './Sign';
import { Logo } from '@ruang-digital/ui/components/logo';

const MEET = [
  { icon: 'whatsapp', name: 'WhatsApp', href: whatsappLink() },
  { icon: 'instagram', name: 'Instagram', href: SITE.instagram },
  { icon: 'tiktok', name: 'TikTok', href: SITE.tiktok },
  { icon: 'bag', name: 'Lynk.id', href: SITE.lynk },
] as const;

export function PublicFooter() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <div className="footer-side">
          <div className="footer-logo"><Logo /></div>
          <ul className="footer-meet">{MEET.map((place) => <li key={place.name}><a href={place.href} aria-label={place.name} title={place.name}><Sign name={place.icon} /></a></li>)}</ul>
        </div>
        <nav aria-label="Halaman">
          <ul className="footer-pages">
            <li><Link href="/portfolio">Karya</Link></li>
            <li><Link href="/services">Layanan</Link></li>
            <li><Link href="/model">Model contoh</Link></li>
            <li><Link href="/harga">Harga</Link></li>
            <li><Link href="/etalase">Etalase</Link></li>
            <li><Link href="/boxqu">BoxQu</Link></li>
            <li><Link href="/request">Kirim kebutuhan</Link></li>
            <li><Link href="/pesanan">Pantau pesanan</Link></li>
            <li><Link href="/contact">Kontak</Link></li>
            <li><Link href="/ulasan">Beri ulasan</Link></li>
            <li><Link href="/privasi">Privasi</Link></li>
          </ul>
        </nav>
      </div>
      <p className="footer-line">{SITE.tagline}</p>
    </footer>
  );
}
