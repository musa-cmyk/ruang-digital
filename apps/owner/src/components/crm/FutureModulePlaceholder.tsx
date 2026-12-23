/**
 * @file apps/owner/src/components/crm/FutureModulePlaceholder.tsx
 * @description Non-interactive indicator for unbuilt future domains without fake data
 */

import * as React from 'react';

export function FutureModulePlaceholder({
  moduleName,
  description,
}: {
  moduleName: string;
  description?: string;
}) {
  return (
    <div className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border border-dashed border-border/60 bg-surface/30 p-6 text-center">
      <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
        {moduleName}: belum tersedia
      </div>
      <p className="max-w-md text-xs text-muted-foreground">
        {description ||
          `Bagian ${moduleName} belum dibuat dan akan ditambahkan pada tahap berikutnya.`}
      </p>
    </div>
  );
}
