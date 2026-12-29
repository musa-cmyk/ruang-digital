import type { Metadata } from 'next';
import Link from 'next/link';
import { NextSteps } from '@/components/layout/NextSteps';
import { Sign } from '@/components/layout/Sign';
import { Page } from '@/components/motion/Page';
import { SITE, whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Kontak', description: 'Hubungi Ruang Digital lewat WhatsApp atau form kebutuhan.', alternates: { canonical: '/contact' } };

const ELSEWHERE = [
  { icon: 'instagram', name: 'Instagram', href: SITE.instagram },
  { icon: 'tiktok', name: 'TikTok', href: SITE.tiktok },
  { icon: 'bag', name: 'Lynk.id', href: SITE.lynk },
] as const;

export default function ContactPage() {
  return (
    <Page name="kontak">
      <section className="wrap contact">
        <div className="contact-main">
          <h1>Kontak</h1>
          <div className="actions">
            <a className="button water button-lime" href={whatsappLink()}><Sign name="whatsapp" size={20} />Chat WhatsApp</a>
            <Link className="button water button-line" href="/request">Isi form kebutuhan</Link>
          </div>
          <ul className="elsewhere">{ELSEWHERE.map((place) => <li key={place.name}><a href={place.href}><Sign name={place.icon} />{place.name}</a></li>)}</ul>
          <NextSteps title="Setelah kamu menghubungi kami" />
        </div>
        <img className="contact-photo" src="/foto/diskusi.webp" alt="" width={1000} height={1000} decoding="async" />
      </section>
    </Page>
  );
}
