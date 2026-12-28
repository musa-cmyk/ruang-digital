import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import { getWorks } from '@/lib/portfolio';
import { NextSteps } from '@/components/layout/NextSteps';
import { RequestForm } from '@/components/request/RequestForm';

export const metadata: Metadata = { title: 'Kirim kebutuhan', description: 'Ceritakan website atau aplikasi yang kamu butuhkan dan terima penawaran tertulis.', alternates: { canonical: '/request' } };

export const revalidate = 300;

/** The same page for everyone, so it can be kept ready. The form itself reads which service or work the visitor came from. */
export default async function RequestPage() {
  const works = (await getWorks().catch(() => [])).map(({ slug, title }) => ({ slug, title }));
  return (
    <Page name="kirim">
      <section className="wrap request">
        <div className="request-intro">
          <h1>Kirim kebutuhan</h1>
          <p className="lead">Tulis dengan bahasa sehari-hari. Kami membalas lewat WhatsApp untuk membahasnya dulu, sebelum ada biaya apa pun.</p>
          <NextSteps title="Setelah terkirim" />
        </div>
        <RequestForm works={works} />
      </section>
    </Page>
  );
}
