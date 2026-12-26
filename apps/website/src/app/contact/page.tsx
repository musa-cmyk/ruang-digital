import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE, whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Kontak', description: 'Hubungi Ruang Digital lewat WhatsApp atau form kebutuhan.', alternates: { canonical: '/contact' } };

export default function ContactPage() {
  return (
    <section className="wrap page-head contact">
      <h1>Kontak</h1>
      <p className="lead">WhatsApp paling cepat untuk bertanya singkat. Untuk kebutuhan yang lebih rinci, pakai form.</p>
      <div className="actions">
        <a className="button water button-lime" href={whatsappLink()}>Chat WhatsApp</a>
        <Link className="button water button-line" href="/request">Isi form kebutuhan</Link>
      </div>
      <p className="social">Yang membalas pesanmu: {SITE.owner}, pengelola Ruang Digital.</p>
      <p className="social">Konten belajar AI kami ada di <a href={SITE.instagram}>Instagram</a> dan <a href={SITE.tiktok}>TikTok</a>. Toko digital kami di <a href={SITE.lynk}>Lynk.id</a>.</p>
    </section>
  );
}
