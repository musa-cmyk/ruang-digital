/**
 * @file apps/owner/src/app/(shell)/crm/leads/loading.tsx
 * @description Loading skeleton for Leads Pipeline & List
 */

import { PageLayout, PageHeader } from '@/components/page';

export default function LeadsLoading() {
  return (
    <PageLayout>
      <PageHeader
        title="Leads"
        description="Pipeline prospek dan peluang bisnis Ruang Digital."
      />

      <div className="flex gap-2">
        <div className="h-9 w-28 rounded bg-muted" />
        <div className="h-9 w-28 rounded bg-muted" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-96 rounded-lg border border-border bg-surface/40 p-3"
          />
        ))}
      </div>
    </PageLayout>
  );
}
