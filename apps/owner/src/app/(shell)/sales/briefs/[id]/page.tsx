import { notFound } from 'next/navigation';
import { BriefEditor } from '@/components/briefs/BriefEditor';
import { PageLayout } from '@/components/page';
import { getBrief } from '@/lib/briefs/service';

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const detail = await getBrief((await params).id);
  if (!detail.success && detail.error.code === 'NOT_FOUND') notFound();
  return (
    <PageLayout className="max-w-4xl">
      {detail.success ? <BriefEditor key={detail.data.brief.id} {...detail.data} /> : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{detail.error.message}</p>}
    </PageLayout>
  );
}
