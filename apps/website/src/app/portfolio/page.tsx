import type { Metadata } from 'next';
import { Closing } from '@/components/layout/Closing';
import { AppTour } from '@/components/work/AppTour';
import { WorkCard } from '@/components/work/WorkCard';
import { getWorks } from '@/lib/portfolio';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Karya',
  description: 'Aplikasi dan situs buatan Ruang Digital, termasuk aplikasi yang kami pakai sendiri.',
  alternates: { canonical: '/portfolio' },
};

export default async function PortfolioPage() {
  const works = await getWorks();
  return (
    <>
      <section className="wrap page-head">
        <h1>Aplikasi dan situs buatan kami</h1>
        <p className="lead">Ada situs usaha, aplikasi kasir, aplikasi sekolah, dan aplikasi Android. Banyak yang bisa langsung kamu buka.</p>
      </section>
      {works.length > 0 && (
        <section className="wrap works-section" aria-label="Daftar karya">
          <ul className="works">{works.map((work) => <li key={work.id}><WorkCard work={work} /></li>)}</ul>
        </section>
      )}
      <section className="tour-band" aria-labelledby="ruang-digital">
        <div className="wrap section">
          <h2 id="ruang-digital">Aplikasi yang kami pakai sendiri</h2>
          <AppTour />
        </div>
      </section>
      <Closing title="Mau yang seperti ini untuk usahamu?" />
    </>
  );
}
