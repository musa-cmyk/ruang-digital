/**
 * @file apps/owner/src/app/(shell)/inbox/[id]/loading.tsx
 * @description Loading skeleton for Inbound Request Detail
 */

import { PageLayout } from '@/components/page';

export default function InboxDetailLoading() {
  return (
    <PageLayout className="max-w-4xl">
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

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="h-72 animate-pulse rounded-lg border border-border bg-surface/50 md:col-span-2" />
        <div className="h-72 animate-pulse rounded-lg border border-border bg-surface/50" />
      </div>
    </PageLayout>
  );
}
