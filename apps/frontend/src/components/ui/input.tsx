import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Input: 40px tall, white well with a 3:1 control ring, violet ring + 4px halo on focus,
 * danger halo when aria-invalid. 16px text on touch screens (no iOS zoom), 14px on desktop.
 */
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-sm bg-surface-well px-3 text-base text-ink shadow-well outline-none sm:text-body',
        'transition-shadow duration-(--duration-ui) ease-out-quart hover:shadow-[0_0_0_1px_var(--ink-subtle)]',
        'placeholder:text-ink-subtle',
        'file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-small file:font-medium file:text-ink',
        'focus-visible:shadow-halo focus-visible:outline-none',
        'aria-invalid:shadow-halo-danger',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
