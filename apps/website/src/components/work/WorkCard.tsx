import Link from 'next/link';
import type { Testimonial } from '@/lib/testimonials';
import { askLink, kindOf, type Work } from '@/lib/portfolio';
import { OpenLink } from './OpenLink';
import { WorkScreens } from './WorkScreens';

export function WorkCard({ work, voice }: { work: Work; voice?: Testimonial }) {
  const page = `/portfolio/${work.slug}`;
  return (
    <article className="work" id={work.slug}>
      <Link href={page} className="work-open" aria-label={`Cerita ${work.title}`} tabIndex={-1}><WorkScreens work={work} /></Link>
      <h3><Link href={page}>{work.title}</Link></h3>
      <p className="work-kind">{kindOf(work)}</p>
      <p>{work.summary}</p>
      {voice && <p className="work-voice">“{voice.quote}”<span>{voice.author_name}{voice.author_role && `, ${voice.author_role}`}</span></p>}
      <div className="work-links">
        <Link href={page}>Baca ceritanya</Link>
        <OpenLink work={work} />
        <Link href={askLink(work)}>Minta yang seperti ini</Link>
      </div>
    </article>
  );
}
