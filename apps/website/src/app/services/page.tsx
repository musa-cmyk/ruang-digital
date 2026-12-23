import type { Metadata } from 'next';
import Link from 'next/link';
import { SERVICES } from '@/lib/services';

export const metadata: Metadata = { title: 'Layanan', description: 'Pembuatan website, aplikasi kasir, aplikasi sekolah, dan template digital dari Ruang Digital.', alternates: { canonical: '/services' } };

export default function ServicesPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>Layanan</h1>
        <p className="lead">Isi pekerjaan bisa ditambah atau dikurangi. Yang disepakati akan tertulis di penawaran.</p>
      </section>
      <div className="wrap offers">
        {SERVICES.map(service => (
          <section key={service.id} id={service.id} className="offer" aria-labelledby={`judul-${service.id}`}>
            <div>
              <h2 id={`judul-${service.id}`}>{service.title}</h2>
              <p>{service.summary}</p>
              <p className="fits">Cocok untuk: {service.fits}</p>
              <Link href={`/request?layanan=${service.id}`} className="button button-dark">Minta penawaran</Link>
            </div>
            <div><h3>Yang bisa dimasukkan</h3><ul>{service.includes.map(item => <li key={item}>{item}</li>)}</ul></div>
          </section>
        ))}
      </div>
    </>
  );
}
