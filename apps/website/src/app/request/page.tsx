import type { Metadata } from 'next';
import { WEBSITE_SERVICES } from '@ruang-digital/business';
import { RequestForm } from '@/components/request/RequestForm';

export const metadata: Metadata = { title: 'Kirim kebutuhan', description: 'Ceritakan website atau aplikasi yang kamu butuhkan dan terima penawaran tertulis.', alternates: { canonical: '/request' } };

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ layanan?: string | string[] }> }) {
  const { layanan } = await searchParams;
  const service = WEBSITE_SERVICES.find(item => item.id === layanan)?.id;
  return (
    <section className="wrap request">
      <div className="request-intro">
        <h1>Kirim kebutuhan</h1>
        <p className="lead">Tulis dengan bahasa sehari-hari. Kami membalas lewat WhatsApp untuk membahasnya dulu, sebelum ada biaya apa pun.</p>
      </div>
      <RequestForm initialService={service} />
    </section>
  );
}
