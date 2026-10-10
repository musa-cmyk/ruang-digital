import * as React from 'react';
import { Card } from '@ruang-digital/ui/components/card';
import { cn } from '@ruang-digital/ui/lib/utils';

export interface MetricCardProps {
  label: React.ReactNode;
  value?: React.ReactNode;
  description?: React.ReactNode;
  status?: React.ReactNode;
  className?: string;
}

export function MetricCard({
  label,
  value,
  description,
  status,
  className,
}: MetricCardProps) {
  const hasValue = value !== undefined && value !== null;

  return (
    <Card
      data-metric-card="true"
      className={cn('flex flex-col justify-between p-4', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </h3>
        {status ? <div className="shrink-0">{status}</div> : null}
      </div>

      <div className="mt-3 flex flex-col gap-1">
        <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          {hasValue ? value : '—'}
        </div>
        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          {description && <p>{description}</p>}
          {!hasValue && (
            <span>Belum tersedia</span>
          )}
        </div>
      </div>
    </Card>
  );
}
