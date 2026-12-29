import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { INVITATION_MODELS, isInvitationModel, kindOfModel, modelOf, sampleOf } from '@ruang-digital/business';
import { InvitationView } from '@/components/invitation/InvitationView';
import { SAMPLE_PHOTOS } from '@/components/invitation/samples';

export const dynamicParams = false;
export const generateStaticParams = () => INVITATION_MODELS.map((model) => ({ model: model.id }));
export async function generateMetadata({ params }: { params: Promise<{ model: string }> }): Promise<Metadata> {
  const { model } = await params;
  return { title: isInvitationModel(model) ? `Contoh undangan ${modelOf(model).name}` : 'Contoh undangan', robots: { index: false, follow: true } };
}

/** A complete invitation with made-up names, so the movement can be seen before choosing. */
export default async function SampleInvitationPage({ params }: { params: Promise<{ model: string }> }) {
  const { model } = await params;
  if (!isInvitationModel(model)) notFound();
  return (
    <div className="inv-page">
      <InvitationView data={sampleOf(model)} model={model} marked={modelOf(model).free} photos={SAMPLE_PHOTOS[model]} />
      <p className="inv-use"><Link prefetch={false} href={kindOfModel(model) === 'nikah' ? '/etalase#undangan' : `/etalase#undangan-${kindOfModel(model)}`}>Model lain</Link><Link prefetch={false} href={`/undangan/buat?model=${model}`}>Pakai model ini</Link></p>
    </div>
  );
}
