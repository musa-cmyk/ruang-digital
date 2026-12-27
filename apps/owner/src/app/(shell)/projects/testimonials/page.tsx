import { PageHeader, PageLayout } from '@/components/page';
import { TestimonialsClient } from '@/components/projects/TestimonialsClient';
import { listClients } from '@/lib/crm/clients-service';
import { WEBSITE_URL } from '@/lib/finance/format';
import { listPortfolio } from '@/lib/portfolio/service';
import { listProjects } from '@/lib/projects/service';
import { listTestimonials } from '@/lib/testimonials/service';

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ proyek?: string }> }) {
  const [{ proyek }, items, clients, works, projects] = await Promise.all([searchParams, listTestimonials(), listClients(), listPortfolio(), listProjects()]);
  const project = projects.success && items.success && !items.data.some((item) => item.project_id === proyek) ? projects.data.find((row) => row.id === proyek) : undefined;
  return (
    <PageLayout>
      <PageHeader title="Testimoni" description="Kata pelanggan yang tampil di beranda dan di halaman karyanya." />
      {!items.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Testimoni gagal dimuat: {items.error.message}</p>
        : <TestimonialsClient key={project?.id} items={items.data} clients={clients.success ? clients.data.map(({ name, phone }) => ({ name, phone })) : []}
          works={works.success ? works.data.map(({ id, title, project_id }) => ({ id, title, project_id })) : []}
          project={project ? { id: project.id, name: project.name, client: project.client_name } : null} siteUrl={WEBSITE_URL} />}
    </PageLayout>
  );
}
