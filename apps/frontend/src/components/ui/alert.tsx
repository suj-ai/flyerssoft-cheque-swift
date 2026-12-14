import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Inline message: a tinted panel with a matching inset ring and a tone icon
 * (never a coloured side bar). Say what happened and what to do next.
 */
const alertVariants = cva(
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-sm px-4 py-3 text-small has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5',
  {
    variants: {
      variant: {
        default:
          'bg-accent-tint text-ink ring-1 ring-accent-edge ring-inset [&>svg]:text-accent-text',
        info: 'bg-info/8 text-ink ring-1 ring-info/20 ring-inset [&>svg]:text-info',
        success: 'bg-success/8 text-ink ring-1 ring-success/20 ring-inset [&>svg]:text-success',
        destructive:
          'bg-danger/8 text-ink ring-1 ring-danger/20 ring-inset [&>svg]:text-danger *:data-[slot=alert-title]:text-danger',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn('col-start-2 min-h-4 font-medium tracking-tight', className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        'col-start-2 grid justify-items-start gap-1 text-small text-ink-muted [&_p]:leading-relaxed',
        className,
      )}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription };
