import * as React from 'react';
import { cn } from '@ruang-digital/ui/lib/utils';

export type DataTableStateStatus =
  | 'empty'
  | 'loading'
  | 'error'
  | 'ready';

export interface DataTableStateProps {
  status: DataTableStateStatus;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function DataTableState({
  status,
  title,
  description,
  children,
  className,
}: DataTableStateProps) {
  if (status === 'ready') {
    return <>{children}</>;
  }

  const defaultTitles: Record<Exclude<DataTableStateStatus, 'ready'>, string> = {
    empty: 'Belum ada data.',
    loading: 'Memuat data...',
    error: 'Data tidak dapat dimuat.',
  };

  const defaultDescriptions: Record<
    Exclude<DataTableStateStatus, 'ready'>,
    string
  > = {
    empty: 'Data akan tampil di sini setelah tersedia.',
    loading: 'Mohon tunggu sementara data disiapkan.',
    error: 'Coba lagi setelah sumber data tersedia.',
  };

  const displayTitle = title ?? defaultTitles[status];
  const displayDescription = description ?? defaultDescriptions[status];

  return (
    <div
      data-data-table-state={status}
      className={cn(
        'flex flex-col items-center justify-center gap-1 p-6 text-center',
        className
      )}
    >
      <p className="text-sm font-medium text-foreground">{displayTitle}</p>
      {displayDescription && (
        <p className="text-xs text-muted-foreground">{displayDescription}</p>
      )}
    </div>
  );
}
