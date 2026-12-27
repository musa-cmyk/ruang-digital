import type { Metadata } from 'next';
import Link from 'next/link';
import { getWorks } from '@/lib/portfolio';
import { SERVICES } from '@/lib/services';

export const metadata: Metadata = { title: 'Layanan', description: 'Pembuatan website, aplikasi kasir, aplikasi sekolah, dan template digital dari Ruang Digital.', alternates: { canonical: '/services' } };

export const revalidate = 300;

export default async function ServicesPage() {
  const works = await getWorks();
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
              <Link href={`/request?layanan=${service.id}`} className="button water button-dark">Minta penawaran</Link>
              {service.id === 'template' && <Link href="/etalase" className="button water button-line">Lihat etalase</Link>}
            </div>
            <div>
              <h3>Yang bisa dimasukkan</h3>
              <ul>{service.includes.map(item => <li key={item}>{item}</li>)}</ul>
              {works.some(work => work.category === service.id) && <div className="offer-works"><h3>Contoh yang sudah jadi</h3>{works.filter(work => work.category === service.id).slice(0, 3).map(work => <Link key={work.id} href={`/portfolio#${work.slug}`}><img src={work.image} alt="" loading="lazy" decoding="async" /><span>{work.title}</span></Link>)}</div>}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
