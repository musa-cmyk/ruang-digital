import * as React from 'react';
import { cn } from '@ruang-digital/ui/lib/utils';

export type DashboardDataStateStatus =
  | 'empty'
  | 'loading'
  | 'error'
  | 'ready';

export interface DashboardDataStateProps {
  status: DashboardDataStateStatus;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function DashboardDataState({
  status,
  title,
  description,
  children,
  className,
}: DashboardDataStateProps) {
  if (status === 'ready') {
    return <>{children}</>;
  }

  if (status === 'loading') {
    return (
      <div
        data-dashboard-state="loading"
        className={cn(
          'flex flex-col items-center justify-center gap-1 rounded-md border border-border/50 bg-muted/20 p-6 text-center',
          className
        )}
      >
        <p className="text-xs font-medium text-foreground">
          {title ?? 'Memuat data...'}
        </p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        data-dashboard-state="error"
        className={cn(
          'flex flex-col items-center justify-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 p-6 text-center text-destructive',
          className
        )}
      >
        <p className="text-xs font-medium text-destructive">
          {title ?? 'Data tidak dapat dimuat.'}
        </p>
        <p className="text-xs text-muted-foreground">
          {description ?? 'Coba lagi setelah koneksi atau sumber data tersedia.'}
        </p>
      </div>
    );
  }

  // status === 'empty'
  return (
    <div
      data-dashboard-state="empty"
      className={cn(
        'flex flex-col items-center justify-center gap-1 rounded-md border border-border/40 bg-muted/10 p-5 text-center',
        className
      )}
    >
      <p className="text-xs font-medium text-foreground">
        {title ?? 'Belum ada aktivitas.'}
      </p>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
