import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  /** Optional icon shown inline above the title (not in a tile). */
  icon?: LucideIcon;
  /** A single next step, usually one Button. */
  action?: ReactNode;
  className?: string;
}

/** Shown when a list or section has nothing yet. Says why, and offers one next step. */
export function EmptyState({ title, description, icon: Icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 rounded-md bg-surface-raised px-6 py-14 text-center shadow-elevation-1',
        className,
      )}
    >
      {Icon && <Icon className="mb-1 size-5 text-ink-subtle" />}
      <p className="text-h3 text-ink">{title}</p>
      {description && <p className="max-w-sm text-body text-ink-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
