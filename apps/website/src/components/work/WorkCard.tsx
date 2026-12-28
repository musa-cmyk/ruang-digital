import Link from 'next/link';
import { askLink, kindOf, type Work } from '@/lib/portfolio';
import { SamePicture } from '@/components/motion/Page';
import { FeedbackButton } from './FeedbackButton';
import { Icon } from './icons';
import { OpenLink } from './OpenLink';
import { Stars, Thumbs } from './Opinions';
import { WorkScreens } from './WorkScreens';

/** The icons carry their name for screen readers and show it under a pointer. */
export function WorkCard({ work }: { work: Work }) {
  const page = `/portfolio/${work.slug}`;
  return (
    <article className="work" id={work.slug}>
      <SamePicture name={`gambar-${work.slug}`}><Link href={page} className="work-open" aria-label={`Cerita ${work.title}`} tabIndex={-1}><WorkScreens work={work} /></Link></SamePicture>
      <div className="work-top"><h3><Link href={page}>{work.title}</Link></h3><Stars work={work} /></div>
      <p className="work-kind">{kindOf(work)}</p>
      <p>{work.summary}</p>
      <div className="work-bar">
        <Link href={page} className="icon-button"><Icon name="story" /><span className="tip">Baca ceritanya</span></Link>
        <OpenLink work={work} icon />
        <Link href={askLink(work)} className="icon-button"><Icon name="similar" /><span className="tip">Minta yang seperti ini</span></Link>
        {work.is_free && <FeedbackButton work={{ id: work.id, title: work.title }} className="icon-button"><Icon name="idea" /><span className="tip">Beri masukan</span></FeedbackButton>}
        <Thumbs work={work} />
      </div>
    </article>
  );
}
