import Link from 'next/link';
import { SITE, whatsappLink } from '@/lib/site';
import { Logo } from '@ruang-digital/ui/components/logo';

export function PublicFooter() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <div>
          <div className="footer-logo"><Logo /></div>
          <p>{SITE.tagline}</p>
        </div>
        <ul>
          <li><Link href="/portfolio">Karya</Link></li>
          <li><Link href="/services">Layanan</Link></li>
          <li><Link href="/request">Kirim kebutuhan</Link></li>
          <li><Link href="/contact">Kontak</Link></li>
        </ul>
        <ul>
          <li><a href={whatsappLink()}>WhatsApp</a></li>
          <li><a href={SITE.instagram}>Instagram</a></li>
          <li><a href={SITE.tiktok}>TikTok</a></li>
        </ul>
      </div>
    </footer>
  );
}
