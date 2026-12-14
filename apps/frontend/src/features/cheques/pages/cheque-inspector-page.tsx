import { ArrowLeftIcon, ChevronDownIcon, ChevronUpIcon, FileSearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAudit, useCheque, useQueueOrder } from '../apis/cheques.queries';
import { AuditTimeline } from '../components/audit-list';
import { ChequeStatusBadge, DemoDataBadge, Kbd, RouteBadge } from '../components/cheque-badges';
import {
  AmountCheck,
  ExtractedFields,
  HeldFor,
  Panel,
  ValidationChecks,
} from '../components/cheque-evidence';
import { ChequeViewer } from '../components/cheque-viewer';
import { DecisionPanel } from '../components/decision-panel';
import { PipelineTrack, type StageState } from '../components/pipeline-track';
import { SlaLeft } from '../components/sla';
import { useDemoClock } from '../hooks/use-demo-clock';
import type { Cheque, ChequeRegion, PipelineStage } from '../types/cheque.types';
import { CHANNEL_LABEL, REASONS } from '../types/cheque.rules';
import { formatTime } from '../types/cheque.format';

export function ChequeInspectorPage() {
  const { id = '' } = useParams();
  const cheque = useCheque(id);
  const order = useQueueOrder();
  const navigate = useNavigate();

  const index = order.data?.indexOf(id) ?? -1;
  const previous = index > 0 ? order.data?.[index - 1] : undefined;
  const next = index >= 0 ? order.data?.[index + 1] : undefined;

  // J / K step through the queue, like a mail client. Ignored while typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target.closest('input, textarea, [contenteditable], [role=dialog]')
      )
        return;
      if (event.key === 'j' && next) navigate(`/cheques/${next}`);
      if (event.key === 'k' && previous) navigate(`/cheques/${previous}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, next, previous]);

  const toolbar = (
    <div className="flex items-center justify-between gap-3">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link to="/review">
          <ArrowLeftIcon />
          Review queue
        </Link>
      </Button>
      {index >= 0 && order.data && (
        <div className="flex items-center gap-1">
          <span className="figures mr-2 hidden text-small text-ink-subtle sm:inline">
            {index + 1} of {order.data.length}
          </span>
          <StepButton to={previous} label="Previous cheque" shortcut="K" icon={<ChevronUpIcon />} />
          <StepButton to={next} label="Next cheque" shortcut="J" icon={<ChevronDownIcon />} />
        </div>
      )}
    </div>
  );

  if (cheque.isPending) return <InspectorSkeleton toolbar={toolbar} />;
  if (cheque.isError)
    return (
      <div className="flex flex-col gap-6">
        {toolbar}
        <EmptyState
          icon={FileSearchIcon}
          title="This cheque is not available"
          description={cheque.error.message}
        />
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      {toolbar}
      <Inspector key={cheque.data.id} cheque={cheque.data} />
    </div>
  );
}

function StepButton({
  to,
  label,
  shortcut,
  icon,
}: {
  to?: string;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {to ? (
          <Button variant="secondary" size="icon-sm" asChild aria-label={label}>
            <Link to={`/cheques/${to}`}>{icon}</Link>
          </Button>
        ) : (
          <Button variant="secondary" size="icon-sm" disabled aria-label={label}>
            {icon}
          </Button>
        )}
      </TooltipTrigger>
      <TooltipContent className="flex items-center gap-2">
        {label} <span className="font-mono opacity-70">{shortcut}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function Inspector({ cheque }: { cheque: Cheque }) {
  const now = useDemoClock();
  const audit = useAudit({ chequeId: cheque.id });
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [highlight, setHighlight] = useState<ChequeRegion | null>(null);
  const open = cheque.status === 'in_review' || cheque.status === 'awaiting_second';

  const stageStates = Object.fromEntries(
    cheque.stages.map((stage) => [stage.stage, stage.outcome === 'flagged' ? 'flagged' : 'pass']),
  ) as Record<PipelineStage, StageState>;
  const durations = Object.fromEntries(
    cheque.stages.map((stage) => [stage.stage, stage.durationMs]),
  );
  const flagCounts = cheque.flags.reduce<Partial<Record<PipelineStage, number>>>((counts, flag) => {
    const stage = REASONS[flag.code].raisedBy;
    counts[stage] = (counts[stage] ?? 0) + 1;
    return counts;
  }, {});

  return (
    <>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="flex flex-wrap items-center gap-2">
            <ChequeStatusBadge status={cheque.status} />
            <RouteBadge route={cheque.route} />
          </p>
          <h1 className="text-h2 text-ink">
            <span className="mr-3 font-mono text-[0.8em] font-normal tracking-normal text-ink-muted">
              {cheque.chequeNumber}
            </span>
            {cheque.extraction.payee.value ?? 'Payee unread'}
          </h1>
          <p className="text-body text-ink-muted">
            Drawn on {cheque.drawnOn} by {cheque.extraction.drawer.value} ·{' '}
            {CHANNEL_LABEL[cheque.channel]}, {cheque.direction} · captured{' '}
            <span className="figures">{formatTime(cheque.capturedAt)}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {open && (
            <span className="text-small text-ink-subtle">
              Decide by <SlaLeft dueAt={cheque.slaDueAt} now={now} />
            </span>
          )}
          <DemoDataBadge />
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(22rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <ChequeViewer cheque={cheque} side={side} onSideChange={setSide} highlight={highlight} />
          <Panel title="Pipeline">
            <div className="px-3 py-5">
              <PipelineTrack states={stageStates} durations={durations} flagCounts={flagCounts} />
            </div>
          </Panel>
          <ExtractedFields cheque={cheque} />
          <ValidationChecks cheque={cheque} />
        </div>

        <aside aria-label="Review" className="flex flex-col gap-6">
          <HeldFor
            cheque={cheque}
            onHighlight={setHighlight}
            onReveal={(flag) => {
              setSide(flag.side ?? 'front');
              setHighlight(flag.region ?? null);
            }}
          />
          <AmountCheck cheque={cheque} />
          <DecisionPanel cheque={cheque} />
          <Panel
            title="Audit trail"
            aside={
              <Link
                to={`/audit?cheque=${cheque.chequeNumber}`}
                className="text-small text-accent-text underline-offset-4 hover:underline"
              >
                Full trail
              </Link>
            }
          >
            <AuditTimeline events={audit.data?.slice(0, 6)} isPending={audit.isPending} />
          </Panel>
          <p className="flex items-center gap-2 text-small text-ink-subtle">
            <Kbd>J</Kbd> next <Kbd>K</Kbd> previous
          </p>
        </aside>
      </div>
    </>
  );
}

function InspectorSkeleton({ toolbar }: { toolbar: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      {toolbar}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5.5 w-48" />
        <Skeleton className="h-8 w-96 max-w-full" />
        <Skeleton className="h-5 w-[32rem] max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(22rem,1fr)]">
        <Skeleton className="aspect-[1000/560] w-full rounded-md" />
        <div className="flex flex-col gap-6">
          <Skeleton className="h-48 w-full rounded-md" />
          <Skeleton className="h-56 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}
