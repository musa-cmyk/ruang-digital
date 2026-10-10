/**
 * @file apps/owner/src/app/(shell)/crm/clients/loading.tsx
 * @description Loading skeleton for Clients List
 */

import { PageLayout, PageHeader } from '@/components/page';

export default function ClientsLoading() {
  return (
    <PageLayout>
      <PageHeader
        eyebrow="CRM"
        title="Clients"
        description="database klien dan organisasi Ruang Digital."
      />

      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-20 animate-pulse rounded-lg border border-border bg-surface/50 p-4"
          />
        ))}
      </div>

      <div className="h-96 animate-pulse rounded-lg border border-border bg-surface/50" />
    </PageLayout>
  );
}
