import { ExternalLink } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { PageHeader, PageLayout } from '@/components/page';
import { DemosClient } from '@/components/sales/DemosClient';
import { demoFiles, listDemos } from '@/lib/demos/service';
import { WEBSITE_URL } from '@/lib/finance/format';
import { mailsFor } from '@/lib/mails/service';

export default async function DemosPage() {
  const demos = await listDemos();
  const items = demos.success ? demos.data : [];
  const [files, mails] = await Promise.all([demoFiles(items.filter((demo) => demo.kind === 'CUSTOM').map((demo) => demo.id)), mailsFor(items.slice(0, 100).map((demo) => demo.id))]);
  return (
    <PageLayout>
      <PageHeader title="Demo" description="Demo gratis yang dibuat pengunjung situs, dan yang minta dibuatkan khusus." actions={<Button asChild variant="outline"><a href={`${WEBSITE_URL}/demo`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Lihat halaman demo</a></Button>} />
      {demos.success ? <DemosClient items={items} files={files} mails={mails} siteUrl={WEBSITE_URL} /> : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{demos.error.message}</p>}
    </PageLayout>
  );
}
