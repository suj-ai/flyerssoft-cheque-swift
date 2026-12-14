import { FlaskConicalIcon } from 'lucide-react';
import { SidePanel, SidePanelLink } from '@/components/common/side-panel';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionStore } from '@/lib/auth/session-store';
import { cn } from '@/lib/utils';
import { useMyDay, useSessionSummary } from '../apis/cheques.queries';
import { useDemoClock } from '../hooks/use-demo-clock';
import { formatMinutes, formatSeconds, formatTime, minutesBetween } from '../types/cheque.format';
import { IccsWindow } from './charts';

const integer = new Intl.NumberFormat('en-AE');

/** Time left to make today's ICCS presentment, said as a figure and drawn on the clearing day. */
export function PresentmentClock() {
  const summary = useSessionSummary();
  const now = useDemoClock();
  const session = summary.data?.session;
  const left = session ? minutesBetween(now, session.presentmentClose) : null;

  return (
    <SidePanel
      title={
        session ? `Presentment closes at ${formatTime(session.presentmentClose)}` : 'Presentment'
      }
    >
      {session && left !== null ? (
        <>
          <p className="flex flex-col gap-0.5">
            <span
              className={cn(
                'figures text-metric',
                left > 0 && left <= 30 ? 'text-warning' : 'text-ink',
              )}
            >
              {left > 0 ? formatMinutes(left) : 'Closed'}
            </span>
            <span className="text-small text-ink-subtle">
              {left > 0
                ? 'left to decide for today’s clearing'
                : 'Decisions from now clear on the next business day.'}
            </span>
          </p>
          <IccsWindow
            compact
            now={now}
            depositCutoff={session.depositCutoff}
            presentmentClose={session.presentmentClose}
          />
        </>
      ) : (
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-[60px] w-full" />
        </div>
      )}
    </SidePanel>
  );
}

/** The signed-in reviewer's own decisions today. A quiet tally, not a leaderboard. */
export function MyDayTally() {
  const reviewerId = useSessionStore((state) => state.user?.id);
  const day = useMyDay(reviewerId);
  const data = day.data;

  return (
    <SidePanel
      title="Your day"
      footer={
        <p className="flex items-center gap-1.5 text-small text-ink-subtle">
          <FlaskConicalIcon aria-hidden className="size-3.5" />
          Demo figures until reviewer statistics exist.
        </p>
      }
    >
      {day.isError ? (
        <p className="text-small text-ink-muted">Your figures could not be loaded.</p>
      ) : data ? (
        <>
          <p className="flex flex-col gap-0.5">
            <span className="figures text-metric text-ink">
              {integer.format(data.approved + data.returned)}
            </span>
            <span className="text-small text-ink-subtle">cheques decided</span>
          </p>
          <p className="text-small text-ink-muted">
            <span className="figures text-ink">{integer.format(data.approved)}</span> approved ·{' '}
            <span className="figures text-ink">{integer.format(data.returned)}</span> returned ·{' '}
            <span className="figures text-ink">{formatSeconds(data.avgHandleSeconds)}</span> each on
            average
            {data.firstDecisionAt && (
              <>
                {' '}
                · first at{' '}
                <span className="figures text-ink">{formatTime(data.firstDecisionAt)}</span>
              </>
            )}
          </p>
        </>
      ) : (
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton className="h-12 w-16" />
          <Skeleton className="h-4 w-52" />
        </div>
      )}
    </SidePanel>
  );
}

/** Three session figures and the way into Clearing, which has the full picture. */
export function SessionPulse() {
  const summary = useSessionSummary();
  const data = summary.data;
  const rows = data
    ? [
        { label: 'Processed today', value: integer.format(data.processed) },
        {
          label: 'Straight through',
          value: `${((data.stp / Math.max(1, data.processed)) * 100).toFixed(1)}%`,
        },
        { label: 'Awaiting a second signature', value: integer.format(data.awaitingSecond) },
      ]
    : null;

  return (
    <SidePanel title="Session" footer={<SidePanelLink to="/clearing">Open clearing</SidePanelLink>}>
      <dl className="flex flex-col">
        {rows
          ? rows.map(({ label, value }) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-4 py-1.5 text-small not-last:border-b"
              >
                <dt className="text-ink-muted">{label}</dt>
                <dd className="figures font-medium text-ink">{value}</dd>
              </div>
            ))
          : Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="my-2 h-4 w-full" />
            ))}
      </dl>
    </SidePanel>
  );
}
