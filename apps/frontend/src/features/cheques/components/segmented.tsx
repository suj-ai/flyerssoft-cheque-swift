import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/**
 * Queue views as one segmented control. Selected sits raised on the sunken track, like the
 * active side-nav item; counts are tabular so the row never shifts as they change.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex max-w-full gap-0.5 overflow-x-auto rounded-sm bg-surface-sunken p-0.5',
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-8 shrink-0 items-center gap-2 rounded-[6px] px-3 text-small font-medium whitespace-nowrap',
              'transition-[background-color,color,box-shadow] duration-(--duration-ui) ease-out-quart',
              'pointer-coarse:min-h-11',
              selected
                ? 'bg-surface-raised text-ink shadow-control'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  'figures min-w-5 rounded-xs px-1 text-center text-label',
                  selected ? 'bg-accent-tint text-accent-text' : 'bg-surface-hover text-ink-subtle',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
