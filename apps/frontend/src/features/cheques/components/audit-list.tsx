import { LinkIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { AuditEvent } from '../types/cheque.types';
import { EVENT_LABEL } from '../types/cheque.rules';
import { formatTimeSeconds, shortHash } from '../types/cheque.format';

const human = (event: AuditEvent) => event.actor !== 'system';

/**
 * A cheque's chain of events, newest first. Each row carries its hash and the hash it links to,
 * so an edited row shows as a broken link. People's actions stand out from the system's.
 */
export function AuditTimeline({
  events,
  isPending,
}: {
  events?: AuditEvent[];
  isPending?: boolean;
}) {
  if (isPending || !events)
    return (
      <ol aria-busy="true" className="flex flex-col">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index} className="flex gap-3 px-5 py-3 not-last:border-b">
            <Skeleton className="h-4 w-16" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3.5 w-64" />
            </div>
          </li>
        ))}
      </ol>
    );

  return (
    <ol className="flex flex-col">
      {events.map((event) => (
        <li
          key={event.seq}
          className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 border-line-hairline px-5 py-3 not-last:border-b"
        >
          <span className="figures pt-px text-small text-ink-subtle">
            {formatTimeSeconds(event.at)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="flex flex-wrap items-baseline gap-x-2 text-small">
              <span className={cn('font-medium', human(event) ? 'text-ink' : 'text-ink-muted')}>
                {EVENT_LABEL[event.type]}
              </span>
              <span className={human(event) ? 'text-ink' : 'text-ink-subtle'}>
                {human(event) ? `by ${event.actor}` : 'system'}
              </span>
            </p>
            <p className="truncate text-small text-ink-muted">{event.summary}</p>
            <p className="flex items-center gap-1.5 font-mono text-[11px] text-ink-subtle">
              <span>#{event.seq}</span>
              <span>{shortHash(event.hash, 8)}</span>
              <LinkIcon aria-label="links to" className="size-3" />
              <span>{shortHash(event.prevHash, 8)}</span>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
