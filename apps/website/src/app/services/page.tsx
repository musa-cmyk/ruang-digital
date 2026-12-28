import type { Metadata } from 'next';
import { Hint } from '@/components/layout/Hint';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { getWorks } from '@/lib/portfolio';
import { ProductCover } from '@ruang-digital/ui/components/product-cover';
import { getProducts } from '@/lib/store';
import { SERVICES } from '@/lib/services';

export const metadata: Metadata = { title: 'Layanan', description: 'Pembuatan website, aplikasi kasir, aplikasi sekolah, dan template digital dari Ruang Digital.', alternates: { canonical: '/services' } };

export const revalidate = 300;

export default async function ServicesPage() {
  const [works, products] = await Promise.all([getWorks(), getProducts()]);
  return (
    <Page name="layanan">
      <section className="wrap page-head is-split">
        <div className="hinted"><h1>Layanan</h1><Hint>Isi pekerjaan bisa ditambah atau dikurangi. Yang disepakati akan tertulis di penawaran.</Hint></div>
        <nav className="jump" aria-label="Pilih layanan">{SERVICES.map(service => <a key={service.id} href={`#${service.id}`}>{service.title}</a>)}</nav>
      </section>
      <div className="wrap offers">
        {SERVICES.map(service => {
          const examples = works.filter(work => work.category === service.id).slice(0, 3);
          return (
            <section key={service.id} id={service.id} className="offer" aria-labelledby={`judul-${service.id}`}>
              <div>
                <h2 id={`judul-${service.id}`}>{service.title}</h2>
                <p>{service.summary}</p>
                <p className="fits">Cocok untuk: {service.fits}</p>
                <h3>Yang bisa dimasukkan</h3>
                <ul>{service.includes.map(item => <li key={item}>{item}</li>)}</ul>
                <div className="actions">
                  <Link href={`/request?layanan=${service.id}`} className="button water button-dark">Minta penawaran</Link>
                  {service.id !== 'template' && <Link href="/model" className="button water button-line">Lihat model contoh</Link>}
                  {service.id === 'template' && <Link href="/etalase" className="button water button-line">Lihat etalase</Link>}
                </div>
              </div>
              <div className="offer-show">
                <div className="offer-scene">
                  <img className="offer-photo" src={`/foto/${service.photo}.webp`} alt="" width={1000} height={625} loading="lazy" decoding="async" />
                  {examples.length > 0 && <Link className="offer-screen" href={`/portfolio/${examples[0]!.slug}`} tabIndex={-1} aria-hidden="true"><img src={examples[0]!.image} alt="" loading="lazy" decoding="async" /></Link>}
                  {service.id === 'template' && products.length > 0 && <Link href="/etalase" className="offer-covers" tabIndex={-1} aria-hidden="true">{products.slice(0, 3).map(product => <ProductCover key={product.slug} name={product.name} art={product.cover_art} color={product.cover_color} picture={product.cover} lazy />)}</Link>}
                </div>
                {examples.length > 0 && <p><strong>Contoh yang sudah jadi</strong>{examples.map(work => <Link key={work.id} href={`/portfolio/${work.slug}`}>{work.title}</Link>)}</p>}
                {service.id === 'template' && products.length > 0 && <p><strong>Contoh yang sudah jadi</strong>{products.slice(0, 3).map(product => <Link key={product.slug} href={`/etalase/${product.slug}`}>{product.name}</Link>)}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </Page>
  );
}
