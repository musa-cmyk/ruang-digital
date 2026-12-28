import { PageHeader, PageLayout } from '@/components/page';
import { PortfolioClient } from '@/components/projects/PortfolioClient';
import { WEBSITE_URL } from '@/lib/finance/format';
import { loadOpinions } from '@/lib/portfolio/opinions';
import { listPortfolio } from '@/lib/portfolio/service';
import { listProjects } from '@/lib/projects/service';

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ proyek?: string }> }) {
  const [{ proyek }, items, projects, opinions] = await Promise.all([searchParams, listPortfolio(), listProjects(), loadOpinions()]);
  const used = new Set(items.success ? items.data.map((item) => item.project_id) : []);
  const finished = projects.success ? projects.data.filter((project) => ['DEPLOYED', 'HANDOVER', 'COMPLETED'].includes(project.status) && !used.has(project.id)).map(({ id, name }) => ({ id, name })) : [];
  return (
    <PageLayout>
      <PageHeader title="Karya" description="Karya yang tampil otomatis di situs Ruang Digital." />
      {!items.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Portofolio gagal dimuat: {items.error.message}</p>
        : <PortfolioClient items={items.data} finished={finished} startWith={proyek ?? null} siteUrl={WEBSITE_URL} opinions={opinions.success ? opinions.data : null} />}
    </PageLayout>
  );
}
