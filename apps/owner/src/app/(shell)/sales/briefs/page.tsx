import { BriefList } from '@/components/briefs/BriefList';
import { PageHeader, PageLayout } from '@/components/page';
import { listBriefs } from '@/lib/briefs/service';
import { listClients } from '@/lib/crm/clients-service';

export default async function BriefsPage() {
  const [briefs, clients] = await Promise.all([listBriefs(), listClients({ includeArchived: false })]);
  return (
    <PageLayout>
      <PageHeader title="Rancangan" description="Dari cerita klien menjadi garis besar yang siap dibahas dan ditawarkan." />
      {briefs.success ? <BriefList briefs={briefs.data} clients={clients.success ? clients.data.map(({ id, name }) => ({ id, name })) : []} />
        : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{briefs.error.message}</p>}
    </PageLayout>
  );
}
