import Link from 'next/link';
import { SITE, whatsappLink } from '@/lib/site';
import { LanguageButton } from '@ruang-digital/ui/components/language';
import { Logo } from '@ruang-digital/ui/components/logo';

export function PublicFooter() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <div className="footer-logo"><Logo /></div>
        <div>
          <h2>Halaman</h2>
          <ul className="footer-pages">
            <li><Link href="/portfolio">Karya</Link></li>
            <li><Link href="/services">Layanan</Link></li>
            <li><Link href="/model">Model contoh</Link></li>
            <li><Link href="/harga">Harga</Link></li>
            <li><Link href="/etalase">Etalase</Link></li>
            <li><Link href="/request">Kirim kebutuhan</Link></li>
            <li><Link href="/pesanan">Pantau pesanan</Link></li>
            <li><Link href="/contact">Kontak</Link></li>
            <li><Link href="/ulasan">Beri ulasan</Link></li>
            <li><Link href="/privasi">Privasi</Link></li>
          </ul>
        </div>
        <div>
          <h2>Temui kami</h2>
          <ul className="footer-meet">
            <li><a href={whatsappLink()}>WhatsApp</a></li>
            <li><a href={SITE.instagram}>Instagram</a></li>
            <li><a href={SITE.tiktok}>TikTok</a></li>
            <li><a href={SITE.lynk}>Lynk.id</a></li>
          </ul>
        </div>
      </div>
      <div className="wrap footer-end"><LanguageButton className="lang-button" /><p>Foto suasana dari Unsplash</p></div>
      <p className="footer-line">{SITE.tagline}</p>
    </footer>
  );
}
