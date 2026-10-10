/**
 * @file apps/owner/src/app/(shell)/crm/clients/[id]/loading.tsx
 * @description Loading skeleton for Client 360 Detail
 */

import { PageLayout } from '@/components/page';

export default function ClientDetailLoading() {
  return (
    <PageLayout>
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-4 w-20 animate-pulse rounded bg-slate-800" />
          <div className="h-8 w-64 animate-pulse rounded bg-slate-800" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 animate-pulse rounded bg-slate-800" />
          <div className="h-9 w-24 animate-pulse rounded bg-slate-800" />
        </div>
      </div>

      <div className="h-10 w-80 animate-pulse rounded bg-slate-800" />
      <div className="h-80 animate-pulse rounded-lg border border-border bg-surface/50" />
    </PageLayout>
  );
}
