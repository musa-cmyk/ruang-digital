import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { emptyInvitation, firstEvent, invitationTitle, kindOfModel, longDate, shownModel } from '@ruang-digital/business';
import { InvitationView } from '@/components/invitation/InvitationView';
import { getInvitation, isSlug, photoLinks } from '@/lib/invitation';

export const dynamic = 'force-dynamic';
const load = cache((slug: string) => (isSlug(slug) ? getInvitation(slug) : Promise.resolve(null)));

/** The title and picture show in the chat when the link is shared. Search engines stay out. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const found = await load((await params).slug);
  const robots = { index: false, follow: false };
  if (found?.state !== 'LIVE') return { title: { absolute: 'Undangan' }, robots, openGraph: { title: 'Undangan', description: '' } };
  const model = shownModel(found.model, found.plan);
  const title = invitationTitle(found.data, kindOfModel(model));
  const description = longDate(firstEvent(found.data)?.date ?? '');
  return { title: { absolute: title }, description, robots, referrer: 'no-referrer', openGraph: { title, description, siteName: '', images: [{ url: `/contoh/undangan/kartu-${model}.jpg`, width: 600, height: 600 }] } };
}

export default async function InvitationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await load(slug);
  if (!found) notFound();
  if (found.state !== 'LIVE') {
    return (
      <section className="wrap page-head inv-page">
        <h1>{found.state === 'EXPIRED' ? 'Undangan ini sudah berakhir' : 'Undangan ini belum bisa dibuka'}</h1>
        <p className="lead">{found.state === 'EXPIRED' ? 'Masa tayangnya sudah habis.' : 'Tanyakan ke pengirimnya, mungkin belum selesai disiapkan.'}</p>
        <div className="actions"><Link className="button water button-line" href="/undangan/buat">Buat undangan sendiri</Link></div>
      </section>
    );
  }
  return <div className="inv-page"><InvitationView data={{ ...emptyInvitation(), ...found.data }} model={shownModel(found.model, found.plan)} marked={found.plan === 'FREE'} photos={photoLinks(slug, found.photos)} /></div>;
}
