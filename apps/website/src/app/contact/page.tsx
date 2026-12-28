import type { Metadata } from 'next';
import Link from 'next/link';
import { NextSteps } from '@/components/layout/NextSteps';
import { Page } from '@/components/motion/Page';
import { SITE, whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Kontak', description: 'Hubungi Ruang Digital lewat WhatsApp atau form kebutuhan.', alternates: { canonical: '/contact' } };

const ELSEWHERE = [
  { name: 'Instagram', text: 'Konten belajar AI dan kabar terbaru.', href: SITE.instagram },
  { name: 'TikTok', text: 'Video pendek seputar AI.', href: SITE.tiktok },
  { name: 'Lynk.id', text: 'Tempat membeli produk digital kami.', href: SITE.lynk },
];

export default function ContactPage() {
  return (
    <Page name="kontak">
      <section className="wrap contact">
        <div className="contact-main">
          <h1>Kontak</h1>
          <p className="lead">WhatsApp paling cepat untuk bertanya singkat. Untuk kebutuhan yang lebih rinci, pakai form.</p>
          <div className="actions">
            <a className="button water button-lime" href={whatsappLink()}>Chat WhatsApp</a>
            <Link className="button water button-line" href="/request">Isi form kebutuhan</Link>
          </div>
          <p className="social">Yang membalas pesanmu: {SITE.owner}, pengelola Ruang Digital.</p>
          <img className="contact-photo" src="/foto/diskusi.webp" alt="" width={1000} height={400} decoding="async" />
        </div>
        <NextSteps title="Setelah kamu menghubungi kami" />
        <ul className="elsewhere">{ELSEWHERE.map((place) => <li key={place.name}><a href={place.href}><strong>{place.name}</strong><span>{place.text}</span></a></li>)}</ul>
      </section>
    </Page>
  );
}
