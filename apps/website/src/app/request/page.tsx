import type { Metadata } from 'next';
<<<<<<< ours
import { WEBSITE_SERVICES } from '@ruang-digital/business';
=======
import { Page } from '@/components/motion/Page';
>>>>>>> theirs
import { getWorks } from '@/lib/portfolio';
import { NextSteps } from '@/components/layout/NextSteps';
import { RequestForm } from '@/components/request/RequestForm';

export const metadata: Metadata = { title: 'Kirim kebutuhan', description: 'Ceritakan website atau aplikasi yang kamu butuhkan dan terima penawaran tertulis.', alternates: { canonical: '/request' } };

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ layanan?: string | string[]; karya?: string | string[] }> }) {
  const { layanan, karya } = await searchParams;
  const service = WEBSITE_SERVICES.find(item => item.id === layanan)?.id;
  const work = typeof karya === 'string' ? (await getWorks().catch(() => [])).find(item => item.slug === karya) : undefined;
  return (
<<<<<<< ours
    <section className="wrap request">
      <div className="request-intro">
        <h1>Kirim kebutuhan</h1>
        <p className="lead">Tulis dengan bahasa sehari-hari. Kami membalas lewat WhatsApp untuk membahasnya dulu, sebelum ada biaya apa pun.</p>
      </div>
      <RequestForm initialService={service} initialMessage={work && `Saya mau aplikasi atau situs seperti ${work.title}. `} />
    </section>
=======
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
>>>>>>> theirs
  );
}
