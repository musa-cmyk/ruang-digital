import * as React from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@ruang-digital/ui/components/card';
import { cn } from '@ruang-digital/ui/lib/utils';

export interface OperationalPanelProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function OperationalPanel({
  title,
  description,
  children,
  footer,
  className,
}: OperationalPanelProps) {
  return (
    <Card
      data-operational-panel="true"
      className={cn('flex flex-col justify-between p-5', className)}
    >
      <div>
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
      </div>

      {footer && (
        <CardFooter className="mt-3 border-t border-border p-0 pt-3">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}
