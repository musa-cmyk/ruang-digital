import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { Closing } from '@/components/layout/Closing';
import { Shelf } from '@/components/store/Shelf';
import { getWorks } from '@/lib/portfolio';
import { getProducts } from '@/lib/store';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Etalase',
  description: 'Template dan alat digital siap pakai dari Ruang Digital, ditambah aplikasi yang boleh dipakai gratis.',
  alternates: { canonical: '/etalase' },
};

const BUYING = [
  { title: 'Coba contohnya', text: 'Contoh gratis ada di halaman setiap produk.' },
  { title: 'Bayar di Lynk.id', text: 'Pilih cara bayar yang tersedia di sana.' },
  { title: 'Terima berkasnya', text: 'Dikirim lewat Lynk.id setelah pembayaran masuk.' },
];

export default async function StorePage() {
  const [products, works] = await Promise.all([getProducts(), getWorks()]);
  const free = works.filter((work) => work.is_free && work.live_url);
  return (
    <Page name="etalase">
      <section className="wrap page-head is-split store-head">
        <h1>Ambil dari rak, langsung dipakai</h1>
        <p className="lead">Template dan alat digital siap pakai. Lihat isinya dulu, ambil kalau cocok.</p>
      </section>
      {products.length > 0 && <section className="wrap" aria-labelledby="siap-pakai"><Shelf products={products} /><ol className="buy-steps" aria-label="Cara membeli">{BUYING.map((step) => <li key={step.title}><strong>{step.title}</strong><span>{step.text}</span></li>)}</ol></section>}
      {free.length > 0 && (
        <section className="free-band" aria-labelledby="rak-gratis">
          <div className="wrap">
            <div className="shelf-head"><h2 id="rak-gratis">Rak gratis</h2><p>Buatan kami yang boleh dipakai siapa saja.</p></div>
            <ul className="free-shelf">{free.map((work) => (
              <li key={work.id}><Link href={`/portfolio/${work.slug}`}><img src={work.image} alt="" loading="lazy" decoding="async" /><strong>{work.title}</strong><span>{work.category === 'android' ? 'Aplikasi Android' : 'Dibuka di browser'}</span></Link></li>
              ))}
              <li className="free-more"><Link href="/portfolio"><strong>Lihat semua karya</strong><span>Termasuk pesanan khusus.</span></Link></li>
            </ul>
          </div>
        </section>
      )}
      <Closing title="Belum ada yang pas? Kami buatkan." />
    </Page>
  );
}
