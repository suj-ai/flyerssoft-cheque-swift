import {
  ArrowRightIcon,
  BadgeCheckIcon,
  ScanLineIcon,
  UploadIcon,
  UserCheckIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useCapture, useCheque, useSamples } from '../apis/cheques.queries';
import { Amount, DemoDataBadge, ReasonBadge } from '../components/cheque-badges';
import { ChequeImage } from '../components/cheque-image';
import { Panel } from '../components/cheque-evidence';
import { PipelineTrack, type StageState } from '../components/pipeline-track';
import type { Channel, Cheque, PipelineStage } from '../types/cheque.types';
import {
  CHANNEL_LABEL,
  REASONS,
  routingAmount,
  SETTLEMENT_LABEL,
  STAGES,
} from '../types/cheque.rules';
import { formatMs, formatTime, shortHash } from '../types/cheque.format';

/** How long each stage shows as running in the demo (real runs take seconds, mostly extraction). */
const DEMO_STAGE_MS: Record<PipelineStage, number> = {
  ingest: 380,
  physical: 520,
  tamper: 460,
  extraction: 1400,
  validation: 360,
  routing: 280,
};

export function CapturePage() {
  const samples = useSamples();
  const capture = useCapture();
  const [channel, setChannel] = useState<Channel>('branch_scanner');
  const [sampleId, setSampleId] = useState('chq-001');
  const [run, setRun] = useState<{ cheque: Cheque; done: number } | null>(null);
  const [session, setSession] = useState<Cheque[]>([]);
  const preview = useCheque(sampleId);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const process = () => {
    timers.current.forEach(clearTimeout);
    setRun(null);
    capture.mutate(
      { sampleId, channel },
      {
        onSuccess: (cheque) => {
          setRun({ cheque, done: 0 });
          // Stamp each stage in turn: the one moving moment on these screens.
          let elapsed = 0;
          STAGES.forEach(({ stage }, index) => {
            elapsed += DEMO_STAGE_MS[stage];
            timers.current.push(
              window.setTimeout(() => {
                setRun((current) => current && { ...current, done: index + 1 });
                if (index === STAGES.length - 1) setSession((list) => [cheque, ...list]);
              }, elapsed),
            );
          });
        },
      },
    );
  };

  const running = capture.isPending || (run !== null && run.done < STAGES.length);
  const reviewSamples = samples.data?.filter((sample) => sample.route === 'review') ?? [];
  const stpSamples = samples.data?.filter((sample) => sample.route === 'stp') ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Capture"
        description="Scan the front and back, pick the channel, and the pipeline checks, reads and routes the cheque in seconds."
        actions={<DemoDataBadge />}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <Panel title="New cheque">
          <div className="flex flex-col gap-5 px-5 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="capture-channel">Channel</Label>
                <Select value={channel} onValueChange={(value) => setChannel(value as Channel)}>
                  <SelectTrigger id="capture-channel" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(CHANNEL_LABEL) as Channel[]).map((value) => (
                      <SelectItem key={value} value={value}>
                        {CHANNEL_LABEL[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-small text-ink-subtle">
                  {channel === 'iccs_inward'
                    ? 'Inward: drawn on us, presented by another bank.'
                    : 'Outward: deposited with us.'}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="capture-sample">Synthetic sample</Label>
                <Select value={sampleId} onValueChange={setSampleId} disabled={!samples.data}>
                  <SelectTrigger id="capture-sample" className="w-full">
                    <SelectValue placeholder="Loading samples" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Expected straight through</SelectLabel>
                      {stpSamples.map((sample) => (
                        <SelectItem key={sample.id} value={sample.id}>
                          {sample.sample}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel>Expected to be held</SelectLabel>
                      {reviewSamples.map((sample) => (
                        <SelectItem key={sample.id} value={sample.id}>
                          {sample.sample}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <p className="text-small text-ink-subtle">
                  From the design&rsquo;s 19 test cheques.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(['front', 'back'] as const).map((side) => (
                <figure key={side} className="flex flex-col gap-2">
                  <figcaption className="flex items-center justify-between text-small">
                    <span className="font-medium text-ink capitalize">{side}</span>
                    <span className="text-ink-subtle">{preview.data ? 'Scanned' : 'Waiting'}</span>
                  </figcaption>
                  <div className="rounded-sm bg-surface-sunken p-2">
                    {preview.data ? (
                      <ChequeImage
                        cheque={preview.data}
                        side={side}
                        showFlags={false}
                        className="rounded-[4px]"
                      />
                    ) : (
                      <Skeleton className="aspect-[1000/460] w-full" />
                    )}
                  </div>
                </figure>
              ))}
            </div>

            <Alert variant="info">
              <UploadIcon />
              <AlertDescription>
                In this demo, extraction reads the sample&rsquo;s ground truth instead of a model,
                as the prototype&rsquo;s mock provider does. Real uploads go to in-region Bedrock
                Nova.
              </AlertDescription>
            </Alert>

            <Button
              size="lg"
              onClick={process}
              loading={capture.isPending}
              disabled={running || !samples.data}
              className="self-start"
            >
              <ScanLineIcon />
              Process cheque
            </Button>
          </div>
        </Panel>

        <RunPanel run={run} />
      </div>

      <SessionList cheques={session} />
    </div>
  );
}

function RunPanel({ run }: { run: { cheque: Cheque; done: number } | null }) {
  if (!run)
    return (
      <EmptyState
        icon={ScanLineIcon}
        title="Nothing processed yet"
        description="Pick a sample and process it to watch each stage check, read and route the cheque."
      />
    );

  const { cheque, done } = run;
  const flaggedStages = new Set(cheque.flags.map((flag) => REASONS[flag.code].raisedBy));
  const states = Object.fromEntries(
    STAGES.map(({ stage }, index) => [
      stage,
      index < done
        ? flaggedStages.has(stage)
          ? 'flagged'
          : 'pass'
        : index === done
          ? 'running'
          : 'pending',
    ]),
  ) as Record<PipelineStage, StageState>;
  const durations = Object.fromEntries(
    cheque.stages.map((stage) => [stage.stage, stage.durationMs]),
  );
  const flagCounts = cheque.flags.reduce<Partial<Record<PipelineStage, number>>>((counts, flag) => {
    const stage = REASONS[flag.code].raisedBy;
    counts[stage] = (counts[stage] ?? 0) + 1;
    return counts;
  }, {});
  const finished = done >= STAGES.length;

  return (
    <Panel
      title="Pipeline run"
      aside={<span className="font-mono text-code text-ink-subtle">{cheque.chequeNumber}</span>}
    >
      <div className="px-3 py-5">
        <PipelineTrack states={states} durations={durations} flagCounts={flagCounts} />
      </div>

      <ol className="border-t" aria-live="polite">
        {STAGES.slice(0, done).map(({ stage, label, checks }) => {
          const stageFlags = cheque.flags.filter((flag) => REASONS[flag.code].raisedBy === stage);
          const result = cheque.stages.find((item) => item.stage === stage);
          return (
            <li
              key={stage}
              className="grid animate-fade-up grid-cols-[6.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-line-hairline px-5 py-2.5"
            >
              <span className="text-small font-medium text-ink">{label}</span>
              <span className="flex min-w-0 flex-wrap items-center gap-1 text-small text-ink-muted">
                {stage === 'ingest' ? (
                  <span className="truncate">
                    SHA-256{' '}
                    <span className="font-mono text-code">
                      {shortHash(cheque.imageHashes.front, 10)}
                    </span>
                    , audit opened
                  </span>
                ) : stageFlags.length ? (
                  stageFlags.map((flag) => <ReasonBadge key={flag.code} code={flag.code} />)
                ) : stage === 'routing' ? (
                  cheque.route === 'stp' ? (
                    'Zero flags, within the limit'
                  ) : (
                    'Held for review'
                  )
                ) : (
                  <span className="truncate">{checks}: passed</span>
                )}
              </span>
              <span className="figures text-small text-ink-subtle">
                {result && formatMs(result.durationMs)}
              </span>
            </li>
          );
        })}
      </ol>

      {finished && <Verdict cheque={cheque} />}
    </Panel>
  );
}

function Verdict({ cheque }: { cheque: Cheque }) {
  const stp = cheque.route === 'stp';
  return (
    <div className="flex animate-fade-up flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full',
            stp ? 'bg-accent-tint text-accent-text shadow-seal' : 'bg-warning/12 text-warning',
          )}
        >
          {stp ? <BadgeCheckIcon className="size-5" /> : <UserCheckIcon className="size-4.5" />}
        </span>
        <div className="flex flex-col">
          <p className="text-body-lg font-semibold text-ink">
            {stp
              ? 'Straight through'
              : `Held for review, ${cheque.flags.length} reason${cheque.flags.length > 1 ? 's' : ''}`}
          </p>
          <p className="text-small text-ink-muted">
            <Amount fils={routingAmount(cheque)} className="text-ink-muted" />
            {' · '}
            {stp && cheque.settlement
              ? `Released for ${SETTLEMENT_LABEL[cheque.settlement]}`
              : 'Waiting in the review queue'}
          </p>
        </div>
      </div>
      <Button variant="secondary" asChild>
        <Link to={`/cheques/${cheque.id}`}>
          {stp ? 'View cheque' : 'Open in inspector'}
          <ArrowRightIcon />
        </Link>
      </Button>
    </div>
  );
}

function SessionList({ cheques }: { cheques: Cheque[] }) {
  if (cheques.length === 0) return null;
  return (
    <Panel
      title="Captured this session"
      aside={<span className="figures text-small text-ink-subtle">{cheques.length}</span>}
    >
      <ul>
        {cheques.map((cheque) => (
          <li key={cheque.id} className="not-last:border-b">
            <Link
              to={`/cheques/${cheque.id}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 transition-colors duration-(--duration-ui) hover:bg-surface-hover focus-visible:-outline-offset-2 sm:grid-cols-[4rem_minmax(0,1fr)_auto_9rem]"
            >
              <span className="figures hidden text-small text-ink-subtle sm:block">
                {formatTime(cheque.capturedAt)}
              </span>
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="font-mono text-code text-ink-muted">{cheque.chequeNumber}</span>
                <span className="truncate font-medium text-ink">
                  {cheque.extraction.payee.value}
                </span>
              </span>
              <Amount fils={routingAmount(cheque)} className="text-right" />
              <span
                className={cn(
                  'text-small sm:text-right',
                  cheque.route === 'stp' ? 'text-success' : 'text-warning',
                )}
              >
                {cheque.route === 'stp' ? 'Straight through' : 'In review'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
