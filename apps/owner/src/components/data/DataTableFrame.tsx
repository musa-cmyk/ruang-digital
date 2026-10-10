import * as React from 'react';
import { Card } from '@ruang-digital/ui/components/card';
import { cn } from '@ruang-digital/ui/lib/utils';

export interface DataTableFrameProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DataTableFrame({
  title,
  description,
  actions,
  children,
  className,
}: DataTableFrameProps) {
  const hasHeader = Boolean(title || description || actions);

  return (
    <Card
      data-data-table-frame="true"
      className={cn('w-full', className)}
    >
      {hasHeader && (
        <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            {title && (
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}
      <div>{children}</div>
    </Card>
  );
}
