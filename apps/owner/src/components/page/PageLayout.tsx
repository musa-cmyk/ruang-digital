import * as React from 'react';
import { cn } from '@ruang-digital/ui/lib/utils';

export interface PageLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function PageLayout({
  children,
  className,
  ...props
}: PageLayoutProps) {
  return (
    <div
      data-page-layout="true"
      className={cn(
        'w-full max-w-7xl mx-auto flex flex-col gap-6 lg:gap-8',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
