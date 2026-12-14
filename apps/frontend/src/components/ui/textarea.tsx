import * as React from 'react';
import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-24 w-full rounded-sm bg-surface-well px-3 py-2 text-base text-ink shadow-well outline-none sm:text-body',
        'transition-shadow duration-(--duration-ui) ease-out-quart placeholder:text-ink-subtle',
        'focus-visible:shadow-halo focus-visible:outline-none aria-invalid:shadow-halo-danger',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
