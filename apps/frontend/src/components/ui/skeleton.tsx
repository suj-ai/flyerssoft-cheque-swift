import { cn } from '@/lib/utils';

/**
 * Architectural skeleton: a layout-matched bar with a low-contrast diagonal sweep.
 * Give it the exact size of the content it stands in for, so swapping causes no layout shift.
 */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        'relative overflow-hidden rounded-xs bg-surface-sunken',
        'after:absolute after:inset-0 after:-translate-x-full after:animate-skeleton-sweep',
        'after:bg-linear-to-r after:from-transparent after:via-highlight after:to-transparent',
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
