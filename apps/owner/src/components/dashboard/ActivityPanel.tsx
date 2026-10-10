import * as React from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@ruang-digital/ui/components/card';
import { cn } from '@ruang-digital/ui/lib/utils';

export interface ActivityPanelProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ActivityPanel({
  title,
  description,
  children,
  className,
}: ActivityPanelProps) {
  return (
    <Card
      data-activity-panel="true"
      className={cn('p-5', className)}
    >
      <CardHeader className="p-0 pb-3">
        <CardTitle className="text-sm font-semibold tracking-tight text-foreground">
          {title}
        </CardTitle>
        {description && (
          <CardDescription className="text-xs text-muted-foreground">
            {description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="p-0 pt-2">
        {children}
      </CardContent>
    </Card>
  );
}
