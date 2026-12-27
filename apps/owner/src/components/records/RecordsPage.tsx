import type { RecordKind } from '@ruang-digital/types';
import { PageHeader, PageLayout } from '@/components/page';
import { RECORD_KINDS } from '@/lib/records/kinds';
import { loadRecords } from '@/lib/records/service';
import { jakartaDate } from '@/lib/finance/format';
import { RecordsClient } from './RecordsClient';

/** One page for all eight lists; the texts and fields come from the kind. */
export async function RecordsPage({ kind }: { kind: RecordKind }) {
  const page = await loadRecords(kind);
  const { title, description } = RECORD_KINDS[kind];
  return (
    <PageLayout>
      <PageHeader title={title} description={description} />
      {page.success ? <RecordsClient kind={kind} today={jakartaDate()} {...page.data} /> : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{page.error.message}</p>}
    </PageLayout>
  );
}
