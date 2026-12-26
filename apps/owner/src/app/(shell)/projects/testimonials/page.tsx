import { PageHeader, PageLayout } from '@/components/page';
import { TestimonialsClient } from '@/components/projects/TestimonialsClient';
import { listClients } from '@/lib/crm/clients-service';
import { WEBSITE_URL } from '@/lib/finance/format';
import { listTestimonials } from '@/lib/testimonials/service';

export default async function TestimonialsPage() {
  const [items, clients] = await Promise.all([listTestimonials(), listClients()]);
  return (
    <PageLayout>
      <PageHeader title="Testimoni" description="Kata pelanggan yang tampil di beranda situs Ruang Digital." />
      {!items.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Testimoni gagal dimuat: {items.error.message}</p>
        : <TestimonialsClient items={items.data} clients={clients.success ? clients.data.map(({ name, phone }) => ({ name, phone })) : []} siteUrl={WEBSITE_URL} />}
    </PageLayout>
  );
}
