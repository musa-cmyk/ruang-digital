import * as React from 'react';
import {
  Card,
  CardHeader,
  CardDescription,
  CardContent,
  CardFooter,
} from '@ruang-digital/ui/components/card';
import { cn } from '@ruang-digital/ui/lib/utils';

export interface FormSectionProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  children,
  footer,
  className,
}: FormSectionProps) {
  return (
    <Card className={cn('w-full', className)}>
      <CardHeader className="space-y-1 p-4 sm:p-6 pb-3 sm:pb-4">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {description && (
          <CardDescription className="text-xs text-muted-foreground">
            {description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0">{children}</CardContent>
      {footer && <CardFooter className="p-4 sm:p-6 pt-0">{footer}</CardFooter>}
    </Card>
  );
}
