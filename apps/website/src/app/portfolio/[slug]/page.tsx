import type { Metadata } from 'next';
import { Page, SamePicture } from '@/components/motion/Page';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Voice } from '@/components/home/Voice';
import { Closing } from '@/components/layout/Closing';
import { FeedbackButton } from '@/components/work/FeedbackButton';
import { Icon } from '@/components/work/icons';
import { Stars, Thumbs } from '@/components/work/Opinions';
import { OpenLink } from '@/components/work/OpenLink';
import { WorkScreens } from '@/components/work/WorkScreens';
import { askLink, getWorks, kindOf, shareImage } from '@/lib/portfolio';
import { getTestimonials } from '@/lib/testimonials';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() { return (await getWorks()).map(({ slug }) => ({ slug })); }
const find = async (params: Props['params']) => { const { slug } = await params; return (await getWorks()).find((work) => work.slug === slug); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const work = await find(params);
  if (!work) return { title: 'Karya' };
  const image = shareImage(work);
  return {
    title: work.title, description: work.summary, alternates: { canonical: `/portfolio/${work.slug}` },
    openGraph: { type: 'article', title: `${work.title}, karya Ruang Digital`, description: work.summary, ...(image ? { images: [{ url: image, width: 1200, height: 630 }] } : {}) },
  };
}

export default async function WorkPage({ params }: Props) {
  const work = await find(params);
  if (!work) notFound();
  const [works, voices] = await Promise.all([getWorks(), getTestimonials()]);
  const mine = voices.filter((voice) => voice.work_id === work.id);
  const story = [['Masalahnya', work.story_problem], ['Yang kami buat', work.story_built], ['Yang bisa dilakukan sekarang', work.story_result]] as const;
  const index = works.findIndex((item) => item.id === work.id);
  const next = works.length > 1 ? works[(index + 1) % works.length] : undefined;
  return (
    <Page name={`karya-${work.slug}`}>
      <article className="wrap work-page">
        <p className="work-back"><Link href="/portfolio">Semua karya</Link></p>
        <header>
          <h1>{work.title}</h1>
          <div>
            <p className="work-kind">{kindOf(work)}</p>
            <p className="lead">{work.summary}</p>
            <div className="actions"><OpenLink work={work} className="button button-dark water" /><Link href={askLink(work)} className="button button-line water">Minta yang seperti ini</Link></div>
            <div className="work-opinion"><Stars work={work} /><Thumbs work={work} />{work.is_free && <FeedbackButton work={{ id: work.id, title: work.title }} className="feedback-link"><Icon name="idea" />Beri masukan</FeedbackButton>}</div>
          </div>
        </header>
        <SamePicture name={`gambar-${work.slug}`}><div><WorkScreens work={work} eager /></div></SamePicture>
        {story.some(([, text]) => text) && <div className="work-story">{story.map(([title, text]) => text && <section key={title}><h2>{title}</h2><p>{text}</p></section>)}</div>}
        {mine.length > 0 && <section className="work-voices" aria-labelledby="kata-pemakai"><h2 id="kata-pemakai">Kata pemakainya</h2><div>{mine.slice(0, 3).map((voice) => <Voice key={voice.id} quote={voice.quote} name={voice.author_name} role={voice.author_role} avatar={voice.avatar} />)}</div></section>}
        {next && <p className="work-next">Karya berikutnya: <Link href={`/portfolio/${next.slug}`}>{next.title}</Link></p>}
      </article>
      <Closing title="Mau yang seperti ini untuk usahamu?" />
    </Page>
  );
}
