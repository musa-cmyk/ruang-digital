/**
 * @file apps/owner/src/app/(shell)/inbox/loading.tsx
 * @description Loading skeleton for Inbound Requests / Inbox List
 */

import { PageLayout, PageHeader } from '@/components/page';

export default function InboxLoading() {
  return (
    <PageLayout>
      <PageHeader
        eyebrow="CRM"
        title="Inbox"
        description="Permintaan masuk dan intake formulir Ruang Digital."
      />

      <div className="flex gap-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-8 w-20 animate-pulse rounded bg-slate-800" />
        ))}
      </div>

      <div className="h-96 animate-pulse rounded-lg border border-border bg-surface/50" />
    </PageLayout>
  );
}
