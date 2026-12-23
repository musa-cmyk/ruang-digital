import type { Metadata } from 'next';
import Link from 'next/link';
import { AppTour } from '@/components/work/AppTour';
import { WorkCard } from '@/components/work/WorkCard';
import { getWorks } from '@/lib/portfolio';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Karya',
  description: 'Lihat aplikasi dan situs buatan Ruang Digital berjalan, termasuk aplikasi yang kami pakai sendiri.',
  alternates: { canonical: '/portfolio' },
};

export default async function PortfolioPage() {
  const works = await getWorks();
  return (
    <>
      <section className="wrap page-head">
        <h1>Karya yang bisa dilihat jalan</h1>
        <p className="lead">Yang pertama adalah aplikasi yang kami pakai sendiri untuk mengurus permintaan, pekerjaan, dan tagihan klien.</p>
      </section>
      <section className="tour-band" aria-labelledby="ruang-digital">
        <div className="wrap section">
          <h2 id="ruang-digital">Ruang Digital, dari pesan masuk sampai dibayar</h2>
          <AppTour />
        </div>
      </section>
      {works.length > 0 && (
        <section className="wrap section" aria-labelledby="karya-lain">
          <h2 id="karya-lain">Karya lainnya</h2>
          <ul className="works">{works.map((work) => <li key={work.id}><WorkCard work={work} /></li>)}</ul>
        </section>
      )}
      <section className="closing">
        <div className="wrap closing-row"><h2>Mau yang seperti ini untuk usahamu?</h2><Link href="/request" className="button button-dark">Kirim kebutuhan</Link></div>
      </section>
    </>
  );
}
