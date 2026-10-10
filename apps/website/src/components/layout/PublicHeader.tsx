import Link from 'next/link';

export function PublicHeader() {
  return (
    <header data-website-slot="header">
      <nav aria-label="Navigasi Utama">
        <div data-website-slot="brand">
          <Link href="/">
            <strong>Ruang Digital</strong>
          </Link>
        </div>
        <ul>
          <li>
            <Link href="/services">Layanan</Link>
          </li>
          <li>
            <Link href="/packages">Paket Solusi</Link>
          </li>
          <li>
            <Link href="/portfolio">Portfolio</Link>
          </li>
          <li>
            <Link href="/contact">Kontak</Link>
          </li>
          <li>
            <Link href="/request">Kirim Kebutuhan</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
