import { ArrowRightIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

interface SidePanelProps {
  /** Names the panel: a quiet heading, since the figures inside carry the weight. */
  title: ReactNode;
  children: ReactNode;
  /** One link or note under a hairline, e.g. "Open clearing". */
  footer?: ReactNode;
  className?: string;
}

/** A narrow panel for a page's side rail: heading, content, optional footer. Never nested. */
export function SidePanel({ title, children, footer, className }: SidePanelProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn('flex flex-col rounded-md bg-surface-raised shadow-elevation-1', className)}
    >
      <div className="flex flex-col gap-3 px-5 pt-4 pb-5">
        <h2 id={id} className="text-small font-medium text-ink-muted">
          {title}
        </h2>
        {children}
      </div>
      {footer && <div className="mt-auto border-t px-5 py-2.5">{footer}</div>}
    </section>
  );
}

/** The footer link of a SidePanel: says where it goes. */
export function SidePanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 rounded-xs text-small font-medium text-ink underline-offset-4 hover:underline [&_svg]:size-3.5 [&_svg]:text-ink-subtle"
    >
      {children}
      <ArrowRightIcon />
    </Link>
  );
}
