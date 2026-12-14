import { ArrowRightIcon, ScanLineIcon } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useReviewQueue, useSessionSummary } from '../apis/cheques.queries';
import { Amount, DemoDataBadge, ReasonBadge } from '../components/cheque-badges';
import { IccsWindow, Meter, ProportionBar } from '../components/charts';
import { SlaLeft } from '../components/sla';
import { useDemoClock } from '../hooks/use-demo-clock';
import type { SessionSummary } from '../types/cheque.types';
import { CATEGORY_LABEL, formatFilsCompact, routingAmount, STAGES } from '../types/cheque.rules';
import { formatDay, formatMinutes, formatTime, minutesBetween } from '../types/cheque.format';

const integer = new Intl.NumberFormat('en-AE');

export function ClearingPage() {
  const summary = useSessionSummary();
  const now = useDemoClock();
  const data = summary.data;

  const closesIn = data ? minutesBetween(now, data.session.presentmentClose) : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Clearing"
        description={
          data && closesIn !== null ? (
            <>
              {formatDay(data.session.date)} · ICCS presentment closes at{' '}
              {formatTime(data.session.presentmentClose)},{' '}
              <span className="figures font-medium text-ink">in {formatMinutes(closesIn)}</span>.
            </>
          ) : (
            'Loading today’s session…'
          )
        }
        actions={
          <>
            <DemoDataBadge />
            <Button variant="secondary" asChild>
              <Link to="/capture">
                <ScanLineIcon />
                Capture cheque
              </Link>
            </Button>
            <Button asChild>
              <Link to="/review">
                Open review queue
                <ArrowRightIcon />
              </Link>
            </Button>
          </>
        }
      />

      <SessionStrip summary={data} />

      <section
        aria-labelledby="clearing-day"
        className="rounded-md bg-surface-raised px-5 pt-4 pb-3 shadow-elevation-1"
      >
        <header className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="clearing-day" className="text-h3 text-ink">
            Clearing day
          </h2>
          <p className="text-small text-ink-muted">
            Deposits by 10:00 clear by 17:00 the same day. Review items must be decided before the
            close to make today&rsquo;s presentment.
          </p>
        </header>
        {data ? (
          <IccsWindow
            now={now}
            depositCutoff={data.session.depositCutoff}
            presentmentClose={data.session.presentmentClose}
          />
        ) : (
          <Skeleton className="h-[68px] w-full" />
        )}
      </section>

      <PipelinePanel summary={data} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <NeedsAttention now={now} />
        <HeldReasons summary={data} />
      </div>
    </div>
  );
}

/** One connected strip: the session's figures share a baseline. The queue figure carries the mark. */
function SessionStrip({ summary }: { summary?: SessionSummary }) {
  const stpShare = summary ? summary.stp / summary.processed : 0;
  const cells = [
    {
      label: 'Processed today',
      value: summary && integer.format(summary.processed),
      hint: 'Outward and inward',
    },
    {
      label: 'Straight through',
      value: summary && integer.format(summary.stp),
      hint: summary ? `${(stpShare * 100).toFixed(1)}% with zero flags` : '',
    },
    {
      label: 'In review',
      value: summary && integer.format(summary.inReview),
      hint: summary ? `${summary.needsMe} not yet picked up` : '',
      mark: true,
    },
    {
      label: 'Returned',
      value: summary && integer.format(summary.returned),
      hint: 'With a reason code',
    },
    {
      label: 'Settled value',
      value: summary && formatFilsCompact(summary.settledValueFils),
      prefix: 'AED',
      hint: 'On-Us and inward, so far',
    },
  ];

  return (
    <section
      aria-label="Session figures"
      className="grid overflow-hidden rounded-md bg-surface-raised shadow-elevation-1 sm:grid-cols-2 lg:grid-cols-5"
    >
      {cells.map(({ label, value, hint, mark, prefix }) => (
        <div
          key={label}
          className="flex flex-col gap-1 border-line-hairline px-5 py-4 not-last:border-b lg:not-last:border-r lg:not-last:border-b-0"
        >
          <p className="flex items-center gap-2 text-small text-ink-muted">
            {mark && <span aria-hidden className="size-1.5 rounded-full bg-action" />}
            {label}
          </p>
          <div className="grid h-8 items-center">
            {value === undefined ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <p className="figures text-metric text-ink">
                {prefix && (
                  <span className="mr-1.5 text-body font-medium text-ink-subtle">{prefix}</span>
                )}
                {value}
              </p>
            )}
          </div>
          <p className="h-5 text-small text-ink-subtle">{hint}</p>
        </div>
      ))}
    </section>
  );
}

function PipelinePanel({ summary }: { summary?: SessionSummary }) {
  const review = summary ? summary.processed - summary.stp : 0;

  return (
    <section aria-labelledby="pipeline" className="rounded-md bg-surface-raised shadow-elevation-1">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b px-5 py-3">
        <h2 id="pipeline" className="text-h3 text-ink">
          Pipeline
        </h2>
        <p className="text-small text-ink-muted">
          In flight now, and flags each stage raised today. Any flag sends a cheque to review.
        </p>
      </header>

      <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {STAGES.map(({ stage, label, checks }, index) => (
          <li
            key={stage}
            className={cn(
              'flex flex-col gap-3 border-line-hairline px-5 py-4',
              'not-last:border-b sm:not-last:border-r lg:border-b-0',
              index === 1 && 'max-sm:border-r-0',
            )}
          >
            <div className="flex flex-col gap-0.5">
              <p className="text-body font-medium text-ink">{label}</p>
              <p className="text-small text-ink-subtle">{checks}</p>
            </div>
            <dl className="mt-auto grid grid-cols-2 gap-2">
              <div>
                <dt className="text-label text-ink-subtle">In flight</dt>
                <dd className="figures text-body-lg font-semibold text-ink">
                  {summary ? summary.inFlight[stage] : <Skeleton className="h-6 w-6" />}
                </dd>
              </div>
              <div>
                <dt className="text-label text-ink-subtle">Flagged</dt>
                <dd
                  className={cn(
                    'figures text-body-lg font-semibold',
                    summary && summary.flaggedByStage[stage] > 0 ? 'text-ink' : 'text-ink-subtle',
                  )}
                >
                  {summary ? summary.flaggedByStage[stage] : <Skeleton className="h-6 w-6" />}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-2.5 border-t px-5 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-small">
          <p className="font-medium text-ink">Routing today</p>
          {summary && (
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-[2px] bg-success" />
                Straight through{' '}
                <span className="figures text-ink">{integer.format(summary.stp)}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-[2px] bg-warning" />
                Human review <span className="figures text-ink">{integer.format(review)}</span>
              </span>
            </p>
          )}
        </div>
        {summary ? (
          <ProportionBar
            segments={[
              {
                key: 'stp',
                value: summary.stp,
                className: 'fill-success',
                label: 'Straight through',
              },
              { key: 'review', value: review, className: 'fill-warning', label: 'Human review' },
            ]}
          />
        ) : (
          <Skeleton className="h-2.5 w-full" />
        )}
        <p className="text-small text-ink-subtle">
          Straight through only when the larger of the figures and words reading is at most AED
          200,000.00 and no check raised a flag.
        </p>
      </div>
    </section>
  );
}

function NeedsAttention({ now }: { now: string }) {
  const queue = useReviewQueue({ filter: 'mine' });
  const items = queue.data?.items.slice(0, 6);

  return (
    <section
      aria-labelledby="needs-attention"
      className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1"
    >
      <header className="flex items-center justify-between gap-4 border-b px-5 py-3">
        <h2 id="needs-attention" className="text-h3 text-ink">
          Next up for you
        </h2>
        <Button variant="ghost" size="sm" asChild className="-mr-2">
          <Link to="/review">
            Whole queue
            <ArrowRightIcon />
          </Link>
        </Button>
      </header>
      <ul aria-busy={!items || undefined}>
        {!items
          ? Array.from({ length: 6 }, (_, index) => (
              <li key={index} className="flex h-16 items-center gap-4 px-5 not-last:border-b">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-4 w-24" />
              </li>
            ))
          : items.map((cheque) => (
              <li key={cheque.id} className="not-last:border-b">
                <Link
                  to={`/cheques/${cheque.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 transition-colors duration-(--duration-ui) hover:bg-surface-hover focus-visible:-outline-offset-2 sm:grid-cols-[minmax(0,1fr)_auto_7.5rem]"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="font-mono text-code text-ink-muted">
                        {cheque.chequeNumber}
                      </span>
                      <span className="truncate font-medium text-ink">
                        {cheque.extraction.payee.value}
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-1">
                      {cheque.flags.slice(0, 2).map((flag) => (
                        <ReasonBadge key={flag.code} code={flag.code} />
                      ))}
                      {cheque.flags.length > 2 && (
                        <span className="text-label text-ink-subtle">
                          +{cheque.flags.length - 2}
                        </span>
                      )}
                    </span>
                  </span>
                  <Amount
                    fils={routingAmount(cheque)}
                    className="text-right text-body font-medium"
                  />
                  <SlaLeft
                    dueAt={cheque.slaDueAt}
                    now={now}
                    className="col-span-2 sm:col-span-1 sm:text-right"
                  />
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}

function HeldReasons({ summary }: { summary?: SessionSummary }) {
  const max = Math.max(1, ...(summary?.reviewReasons.map((reason) => reason.count) ?? [1]));
  return (
    <section
      aria-labelledby="held-reasons"
      className="flex flex-col rounded-md bg-surface-raised shadow-elevation-1"
    >
      <header className="border-b px-5 py-3">
        <h2 id="held-reasons" className="text-h3 text-ink">
          Why cheques are held
        </h2>
      </header>
      <ul className="flex flex-col gap-3.5 px-5 py-4">
        {!summary
          ? Array.from({ length: 6 }, (_, index) => (
              <li key={index} className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-1.5 w-full" />
              </li>
            ))
          : summary.reviewReasons.map(({ category, count }) => (
              <li key={category} className="flex flex-col gap-1.5">
                <p className="flex items-baseline justify-between gap-3 text-small">
                  <Link
                    to={`/review?category=${category}`}
                    className="rounded-xs text-ink underline-offset-4 hover:underline"
                  >
                    {CATEGORY_LABEL[category]}
                  </Link>
                  <span className="figures text-ink-muted">{count}</span>
                </p>
                <Meter
                  value={count / max}
                  className={category === 'tamper' ? 'fill-danger' : 'fill-ink-muted'}
                  label={`${CATEGORY_LABEL[category]}: ${count}`}
                />
              </li>
            ))}
      </ul>
      <p className="mt-auto border-t px-5 py-3 text-small text-ink-subtle">
        A cheque can be held for more than one reason.
      </p>
    </section>
  );
}
