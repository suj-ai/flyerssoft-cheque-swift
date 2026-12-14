import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';
import { OrbitLoader } from './orbit-loader';

/**
 * Cheque Swift button.
 * - default (primary): Cheque Swift violet, top sheen, violet edge and a soft glow. One per view.
 * - secondary: white panel with a hairline ring. outline: ring only. ghost: hover wash only.
 * - link: accent text with underline. destructive: irreversible actions, always confirmed first.
 * Heights 32 / 36 / 44px; at least 44px on touch screens.
 * Motion (Emil): press scale(.97) over 160ms ease-out; colour changes 150ms; exact properties only.
 */
const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-2 rounded-sm font-medium whitespace-nowrap select-none',
    'transition-[transform,background-color,box-shadow,color,opacity] duration-(--duration-press) ease-out-expo',
    'active:scale-[0.97]',
    'disabled:pointer-events-none disabled:opacity-50 aria-busy:pointer-events-none',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    'pointer-coarse:min-h-11',
  ],
  {
    variants: {
      variant: {
        default:
          'bg-action text-on-action shadow-action hover:bg-action-hover active:bg-action-press',
        destructive:
          'bg-danger text-on-action shadow-[inset_0_1px_0_var(--action-sheen)] hover:opacity-90 dark:text-plum-950',
        secondary: 'bg-surface-raised text-ink shadow-control hover:bg-surface-subtle',
        outline:
          'bg-transparent text-ink shadow-[0_0_0_1px_var(--line-strong)] hover:bg-surface-hover',
        ghost: 'text-ink-muted hover:bg-surface-hover hover:text-ink',
        link: 'h-auto! px-0! text-accent-text underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 px-3 text-small',
        default: 'h-9 px-3.5 text-body',
        lg: 'h-11 px-5 text-body-lg',
        icon: 'size-9',
        'icon-sm': 'size-8',
        'icon-lg': 'size-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Morphs the label into an orbit loader in the same footprint (shown after 200ms). */
    loading?: boolean;
  };

function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, className }));
  // A native button stacks label and loader in one grid cell so its width never changes.
  const buttonClasses = cn(classes, 'inline-grid grid-cols-1 place-items-center');

  if (asChild) {
    return (
      <Slot.Root data-slot="button" className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      data-slot="button"
      data-variant={variant ?? 'default'}
      className={buttonClasses}
      disabled={disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {/* Every state shares one grid cell, so width never changes while loading. */}
      <span
        className={cn(
          'col-start-1 row-start-1 inline-flex items-center gap-2 transition-[opacity,filter] duration-(--duration-state) ease-out-expo',
          loading && 'opacity-0 blur-[2px]',
        )}
      >
        {children}
      </span>
      {loading && (
        <span className="col-start-1 row-start-1 inline-flex animate-delayed-in items-center">
          <OrbitLoader size={16} tone="current" />
        </span>
      )}
    </button>
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
