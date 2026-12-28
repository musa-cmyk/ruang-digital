import Link from 'next/link';
import { askLink, kindOf, type Work } from '@/lib/portfolio';
import { SamePicture } from '@/components/motion/Page';
import { OpenLink } from './OpenLink';
import { WorkScreens } from './WorkScreens';

export function WorkCard({ work }: { work: Work }) {
  const page = `/portfolio/${work.slug}`;
  return (
    <article className="work" id={work.slug}>
      <SamePicture name={`gambar-${work.slug}`}><Link href={page} className="work-open" aria-label={`Cerita ${work.title}`} tabIndex={-1}><WorkScreens work={work} /></Link></SamePicture>
      <h3><Link href={page}>{work.title}</Link></h3>
      <p className="work-kind">{kindOf(work)}</p>
      <p>{work.summary}</p>
      <div className="work-links">
        <Link href={page}>Baca ceritanya</Link>
        <OpenLink work={work} />
        <Link href={askLink(work)}>Minta yang seperti ini</Link>
      </div>
    </article>
  );
}
