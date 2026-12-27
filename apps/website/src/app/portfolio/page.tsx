import type { Metadata } from 'next';
import { Closing } from '@/components/layout/Closing';
import { AppTour } from '@/components/work/AppTour';
import { WorkCard } from '@/components/work/WorkCard';
import { getWorks } from '@/lib/portfolio';
import { getTestimonials } from '@/lib/testimonials';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Karya',
  description: 'Lihat aplikasi dan situs buatan Ruang Digital berjalan, termasuk aplikasi yang kami pakai sendiri.',
  alternates: { canonical: '/portfolio' },
};

export default async function PortfolioPage() {
  const [works, voices] = await Promise.all([getWorks(), getTestimonials()]);
  return (
    <>
      <section className="wrap page-head">
        <h1>Karya yang bisa dilihat jalan</h1>
        <p className="lead">Situs, aplikasi kasir, aplikasi sekolah, dan aplikasi Android yang sudah jadi. Banyak yang bisa langsung kamu buka.</p>
      </section>
      {works.length > 0 && (
        <section className="wrap works-section" aria-label="Daftar karya">
          <ul className="works">{works.map((work) => <li key={work.id}><WorkCard work={work} voice={voices.find((voice) => voice.work_id === work.id)} /></li>)}</ul>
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
