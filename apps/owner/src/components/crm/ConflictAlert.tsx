/**
 * @file apps/owner/src/components/crm/ConflictAlert.tsx
 * @description Safe optimistic conflict warning banner with reload trigger
 */

'use client';

import * as React from 'react';
import { Button } from '@ruang-digital/ui/components/button';

export interface ConflictAlertProps {
  message?: string;
  onReload?: () => void;
}

export function ConflictAlert({
  message = 'Data telah berubah oleh proses lain. Muat ulang data dan coba lagi.',
  onReload,
}: ConflictAlertProps) {
  const handleReload = () => {
    if (onReload) {
      onReload();
    } else {
      window.location.reload();
    }
  };

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3">
        <svg
          className="h-5 w-5 shrink-0 text-amber-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <span className="text-sm font-medium">{message}</span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleReload}
        className="shrink-0 border-amber-500/40 text-amber-300 hover:bg-amber-500/20"
      >
        Muat Ulang
      </Button>
    </div>
  );
}
