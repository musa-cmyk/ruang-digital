import * as React from 'react';
import { cn } from '../lib/utils';
import { Label, type LabelProps } from './label';

export interface FieldProps extends React.HTMLAttributes<HTMLDivElement> {
  'data-invalid'?: boolean;
}

export const Field = React.forwardRef<HTMLDivElement, FieldProps>(
  ({ className, 'data-invalid': dataInvalid, ...props }, ref) => {
    return (
      <div
        ref={ref}
        data-invalid={dataInvalid ? '' : undefined}
        className={cn('flex flex-col gap-1.5', className)}
        {...props}
      />
    );
  }
);
Field.displayName = 'Field';

export interface FieldLabelProps extends LabelProps {}

export const FieldLabel = React.forwardRef<
  React.ElementRef<typeof Label>,
  FieldLabelProps
>(({ className, ...props }, ref) => {
  return (
    <Label
      ref={ref}
      className={cn('data-[invalid]:text-destructive', className)}
      {...props}
    />
  );
});
FieldLabel.displayName = 'FieldLabel';

export interface FieldDescriptionProps
  extends React.HTMLAttributes<HTMLParagraphElement> {}

export const FieldDescription = React.forwardRef<
  HTMLParagraphElement,
  FieldDescriptionProps
>(({ className, ...props }, ref) => {
  return (
    <p
      ref={ref}
      className={cn('text-xs text-muted-foreground', className)}
      {...props}
    />
  );
});
FieldDescription.displayName = 'FieldDescription';

export interface FieldErrorProps
  extends React.HTMLAttributes<HTMLParagraphElement> {}

export const FieldError = React.forwardRef<
  HTMLParagraphElement,
  FieldErrorProps
>(({ className, ...props }, ref) => {
  return (
    <p
      ref={ref}
      className={cn('text-xs font-medium text-destructive', className)}
      {...props}
    />
  );
});
FieldError.displayName = 'FieldError';
