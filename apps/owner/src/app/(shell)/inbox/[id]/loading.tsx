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
          <div className="h-4 w-20 rounded bg-muted" />
          <div className="h-8 w-64 rounded bg-muted" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 rounded bg-muted" />
          <div className="h-9 w-24 rounded bg-muted" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="h-72 rounded-lg border border-border bg-surface/50 md:col-span-2" />
        <div className="h-72 rounded-lg border border-border bg-surface/50" />
      </div>
    </PageLayout>
  );
}
