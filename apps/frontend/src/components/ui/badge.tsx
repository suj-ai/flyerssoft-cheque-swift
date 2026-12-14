import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

/**
 * Status chip: sentence case, a leading dot carries state by shape as well as colour
 * (solid = settled, ring = waiting). Status colours mean state, never decoration.
 */
const badgeVariants = cva(
  'inline-flex h-5.5 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-xs px-2 text-label whitespace-nowrap tabular-nums [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-accent-tint text-accent-text ring-1 ring-accent-edge ring-inset',
        secondary: 'bg-surface-sunken text-ink-muted',
        success: 'bg-success/10 text-success ring-1 ring-success/20 ring-inset',
        warning: 'bg-warning/10 text-warning ring-1 ring-warning/20 ring-inset',
        destructive: 'bg-danger/10 text-danger ring-1 ring-danger/20 ring-inset',
        outline: 'text-ink-muted ring-1 ring-line-strong ring-inset',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';
  return (
    <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
