import { ArrowRightIcon, CheckCheckIcon, CircleAlertIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionStore } from '@/lib/auth/session-store';
import { cn } from '@/lib/utils';
import { useReviewQueue, useSessionSummary } from '../apis/cheques.queries';
import { useDemoClock } from '../hooks/use-demo-clock';
import type { Cheque } from '../types/cheque.types';
import { routingAmount } from '../types/cheque.rules';
import { formatDay, formatMinutes, formatTime, minutesBetween } from '../types/cheque.format';
import { Amount, ApprovalMeter, ReasonBadge } from './cheque-badges';
import { Meter } from './charts';
import { SlaLeft } from './sla';

const ROWS = 8;

/** The signed-in reviewer's open items: everything they can still sign, oldest due first. */
function useMyQueue() {
  const reviewerId = useSessionStore((state) => state.user?.id);
  return useReviewQueue({ filter: 'mine', reviewerId });
}

/**
 * Share of the item's review window already used, 0–1: from capture to its SLA due time. Full means
 * overdue. It says what the words beside it cannot: how long this cheque has already waited.
 */
function windowUsed(capturedAt: string, dueAt: string, now: string) {
  const window = minutesBetween(capturedAt, dueAt);
  if (window <= 0) return 1;
  return Math.min(1, Math.max(0.04, minutesBetween(capturedAt, now) / window));
}

const tone = (minutesLeft: number) =>
  minutesLeft < 0 ? 'fill-danger' : minutesLeft <= 30 ? 'fill-warning' : 'fill-ink-muted';

/** The page lead: how many cheques wait on this reviewer and how close the oldest is. */
export function DeskLead() {
  const queue = useMyQueue();
  const summary = useSessionSummary();
  const now = useDemoClock();
  const day = summary.data ? formatDay(summary.data.session.date) : null;
  const items = queue.data?.items;

  if (!items) return <>{day ? `${day} · ` : ''}Loading your desk…</>;
  const next = items[0];
  if (!next?.slaDueAt) return <>{day} · Nothing is waiting on you.</>;

  const left = minutesBetween(now, next.slaDueAt);
  return (
    <>
      {day} · <span className="figures font-medium text-ink">{items.length}</span>{' '}
      {items.length === 1 ? 'cheque is' : 'cheques are'} waiting on you.{' '}
      {left < 0 ? (
        <>
          The oldest is{' '}
          <span className="figures font-medium whitespace-nowrap text-danger">
            {formatMinutes(left)} overdue
          </span>
          .
        </>
      ) : (
        <>
          The next is due at{' '}
          <span className="figures font-medium whitespace-nowrap text-ink">
            {formatTime(next.slaDueAt)}
          </span>
          .
        </>
      )}
    </>
  );
}

/** The page's one primary action: open the item due soonest in the inspector. */
export function StartNextReview({ className }: { className?: string }) {
  const queue = useMyQueue();
  const next = queue.data?.items[0];

  if (queue.data && !next)
    return (
      <Button variant="secondary" asChild className={className}>
        <Link to="/review">
          Open review queue
          <ArrowRightIcon />
        </Link>
      </Button>
    );
  if (!next)
    return (
      <Button disabled className={className}>
        Start next review
        <ArrowRightIcon />
      </Button>
    );
  return (
    <Button asChild className={className}>
      <Link to={`/cheques/${next.id}`}>
        Start next review
        <ArrowRightIcon />
      </Link>
    </Button>
  );
}

/**
 * "Waiting on you": the reviewer's open items as rows ranked by due time. Time left is said in
 * words and drawn as length on one shared scale; overdue and nearly due rows also change colour.
 */
export function DeskQueue() {
  const queue = useMyQueue();
  const summary = useSessionSummary();
  const now = useDemoClock();
  const items = queue.data?.items;
  const rest = items ? items.length - ROWS : 0;

  return (
    <section
      aria-labelledby="waiting-on-you"
      className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1"
    >
      <header className="flex items-center justify-between gap-4 border-b px-5 py-3">
        <h2 id="waiting-on-you" className="flex items-baseline gap-2 text-h3 text-ink">
          Waiting on you
          {items && items.length > 0 && (
            <span className="figures text-body font-medium text-ink-subtle">{items.length}</span>
          )}
        </h2>
        <Button variant="ghost" size="sm" asChild className="-mr-2">
          <Link to="/review">
            Whole queue
            <ArrowRightIcon />
          </Link>
        </Button>
      </header>

      {queue.isError ? (
        <EmptyState
          icon={CircleAlertIcon}
          title="Your queue could not be loaded"
          description={queue.error.message}
          action={
            <Button variant="secondary" onClick={() => void queue.refetch()}>
              Try again
            </Button>
          }
          className="rounded-none shadow-none"
        />
      ) : !items ? (
        <ul aria-busy="true" aria-label="Loading your queue">
          {Array.from({ length: 6 }, (_, index) => (
            <li
              key={index}
              className="grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-5 px-5 not-last:border-b sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
            >
              <span className="hidden flex-col gap-2 sm:flex">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-1.5 w-full" />
              </span>
              <span className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-4 w-32" />
              </span>
              <Skeleton className="h-4 w-24" />
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        <EmptyState
          icon={CheckCheckIcon}
          title="Nothing is waiting on you"
          description={
            summary.data && summary.data.inReview > 0
              ? `Every open item has your signature or is with another reviewer. ${summary.data.inReview} are in today’s queue.`
              : 'Cheques the pipeline holds for review land here, the one due soonest first.'
          }
          action={
            <Button variant="secondary" asChild>
              <Link to="/review">Open review queue</Link>
            </Button>
          }
          className="rounded-none shadow-none"
        />
      ) : (
        <>
          <ul>
            {items.slice(0, ROWS).map((cheque) => (
              <DeskRow key={cheque.id} cheque={cheque} now={now} />
            ))}
          </ul>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t px-5 py-3 text-small text-ink-subtle">
            <span>
              Soonest due first. Each bar is the share of that cheque&rsquo;s review window already
              used, from capture to its due time.
            </span>
            {rest > 0 && (
              <Link
                to="/review?view=mine"
                className="rounded-xs font-medium text-ink underline-offset-4 hover:underline"
              >
                {rest} more due later
              </Link>
            )}
          </p>
        </>
      )}
    </section>
  );
}

function DeskRow({ cheque, now }: { cheque: Cheque; now: string }) {
  const left = cheque.slaDueAt ? minutesBetween(now, cheque.slaDueAt) : null;
  const signed = cheque.approvals.filter((approval) => approval.decision === 'approve');
  const coSign = cheque.status === 'awaiting_second';
  const reasons = cheque.flags.slice(0, coSign ? 1 : 2);
  const hidden = cheque.flags.length - reasons.length;

  return (
    <li className="not-last:border-b">
      <Link
        to={`/cheques/${cheque.id}`}
        className={cn(
          'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 px-5 py-3',
          'sm:grid-cols-[9rem_minmax(0,1fr)_auto]',
          'transition-colors duration-(--duration-ui) hover:bg-surface-hover focus-visible:-outline-offset-2',
        )}
      >
        <span className="order-last col-span-2 flex flex-col gap-1.5 sm:order-none sm:col-span-1">
          <SlaLeft dueAt={cheque.slaDueAt} now={now} />
          {left !== null && cheque.slaDueAt && (
            <span aria-hidden>
              <Meter
                value={windowUsed(cheque.capturedAt, cheque.slaDueAt, now)}
                className={tone(left)}
                label="Review window used"
              />
            </span>
          )}
        </span>

        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 sm:flex-nowrap">
            <span className="font-mono text-code text-ink-muted">{cheque.chequeNumber}</span>
            <span className="font-medium text-ink sm:truncate">
              {cheque.extraction.payee.value ?? 'Payee unreadable'}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {coSign && (
              <span className="inline-flex flex-wrap items-center gap-x-2 text-small text-ink-muted">
                <ApprovalMeter approved={signed.length} needed={2} />
                {signed[0] && <span>signed by {signed[0].reviewer}</span>}
              </span>
            )}
            {reasons.map((flag) => (
              <ReasonBadge key={flag.code} code={flag.code} />
            ))}
            {hidden > 0 && <span className="text-label text-ink-subtle">+{hidden}</span>}
          </span>
        </span>

        <Amount fils={routingAmount(cheque)} className="text-right text-body font-medium" />
      </Link>
    </li>
  );
}
