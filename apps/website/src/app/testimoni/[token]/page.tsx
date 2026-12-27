import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VoiceForm } from '@/components/home/VoiceForm';
import { isLinkToken } from '@/lib/quotation';
import { SITE } from '@/lib/site';
import { getTestimonialRequest } from '@/lib/testimonials';
import { send } from './actions';

export const metadata: Metadata = { title: 'Tulis testimoni', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

export default async function TestimonialPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isLinkToken(token)) notFound();
  const request = await getTestimonialRequest(token);
  if (!request) notFound();
  return (
    <section className="wrap page-head voice-page">
      {request.state === 'SENT' ? <><h1>Sudah diterima</h1><p className="lead">Testimoni dari tautan ini sudah masuk. Terima kasih sudah meluangkan waktu.</p></>
        : <><h1>Ceritakan hasilnya</h1><p className="lead">Tulis apa adanya, dengan bahasamu sendiri. {SITE.owner} membacanya sebelum tampil di situs.</p><VoiceForm send={send} token={token} recipient={request.recipient_name} /></>}
    </section>
  );
}
