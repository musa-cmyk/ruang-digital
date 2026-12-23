import Link from 'next/link';
import { SITE, whatsappLink } from '@/lib/site';

export function PublicFooter() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <div>
          <p className="footer-name">{SITE.name}</p>
          <p>{SITE.tagline}</p>
        </div>
        <ul>
          <li><Link href="/services">Layanan</Link></li>
          <li><Link href="/request">Kirim kebutuhan</Link></li>
          <li><Link href="/contact">Kontak</Link></li>
        </ul>
        <ul>
          <li><a href={whatsappLink()}>WhatsApp {SITE.whatsappDisplay}</a></li>
          <li><a href={SITE.instagram}>Instagram</a></li>
          <li><a href={SITE.tiktok}>TikTok</a></li>
        </ul>
      </div>
    </footer>
  );
}
