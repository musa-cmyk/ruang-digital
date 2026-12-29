import type { Metadata } from 'next';
import Link from 'next/link';
import { Closing } from '@/components/layout/Closing';
import { Sign } from '@/components/layout/Sign';
import { Page } from '@/components/motion/Page';
import { SERVICES } from '@/lib/services';

export const metadata: Metadata = { title: 'Layanan', description: 'Pembuatan website, aplikasi kasir, aplikasi sekolah, dan template digital dari Ruang Digital.', alternates: { canonical: '/services' } };

export default function ServicesPage() {
  return (
    <Page name="layanan">
      <section className="wrap page-head"><h1>Layanan</h1></section>
      <ul className="wrap offers">
        {SERVICES.map((service) => {
          const more = service.id === 'template' ? { href: '/etalase#template', label: 'Lihat etalase' } : { href: '/model', label: 'Lihat contoh' };
          return (
            <li key={service.id} id={service.id} className="offer">
              <div className="offer-photo"><img src={`/foto/${service.photo}.webp`} alt="" width={1000} height={520} decoding="async" /></div>
              <h2>{service.title}</h2>
              <ul>{service.includes.map((item) => <li key={item.text}><Sign name={item.icon} />{item.text}</li>)}</ul>
              <div className="actions">
                <Link href={`/request?layanan=${service.id}`} className="button water button-dark">Minta penawaran</Link>
                <Link href={more.href} className="button water button-line">{more.label}</Link>
              </div>
            </li>
          );
        })}
      </ul>
      <Closing title="Pekerjaan apa yang paling ingin kamu bereskan?" />
    </Page>
  );
}
