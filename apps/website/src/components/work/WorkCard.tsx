import Link from 'next/link';
import type { Work } from '@/lib/portfolio';
import { SamePicture } from '@/components/motion/Page';
import { OpenLink } from './OpenLink';
import { Thumbs } from './Opinions';
import { WorkScreens } from './WorkScreens';

/** A picture, a name and two icons. Everything else is told on the page of the work itself. */
export function WorkCard({ work }: { work: Work }) {
  const page = `/portfolio/${work.slug}`;
  return (
    <article className="work" id={work.slug}>
      <SamePicture name={`gambar-${work.slug}`}><Link href={page} className="work-open" aria-label={`Cerita ${work.title}`} tabIndex={-1}><WorkScreens work={work} /></Link></SamePicture>
      <div className="work-top">
        <h3><Link href={page}>{work.title}</Link></h3>
        <OpenLink work={work} icon />
        <Thumbs work={work} brief />
      </div>
    </article>
  );
}
