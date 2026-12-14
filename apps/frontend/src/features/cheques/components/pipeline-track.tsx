import { CheckIcon, FlagIcon } from 'lucide-react';
import { OrbitLoader } from '@/components/ui/orbit-loader';
import { cn } from '@/lib/utils';
import type { PipelineStage } from '../types/cheque.types';
import { STAGES } from '../types/cheque.rules';
import { formatMs } from '../types/cheque.format';

export type StageState = 'pending' | 'running' | 'pass' | 'flagged';

interface PipelineTrackProps {
  states: Record<PipelineStage, StageState>;
  durations?: Partial<Record<PipelineStage, number>>;
  /** Flag counts per stage, shown under the label. */
  flagCounts?: Partial<Record<PipelineStage, number>>;
  className?: string;
}

/**
 * The six pipeline stages for one cheque, left to right. A stage stamps its result (tick or flag)
 * rather than disappearing; the connector fills as work moves on. Motion only on state change.
 */
export function PipelineTrack({ states, durations, flagCounts, className }: PipelineTrackProps) {
  return (
    <ol className={cn('grid grid-cols-6', className)} aria-label="Pipeline stages">
      {STAGES.map(({ stage, label }, index) => {
        const state = states[stage];
        const done = state === 'pass' || state === 'flagged';
        const flags = flagCounts?.[stage] ?? 0;
        return (
          <li key={stage} className="relative flex flex-col items-center gap-2 text-center">
            {index > 0 && (
              <span
                aria-hidden
                className="absolute top-3 right-1/2 left-[-50%] h-px bg-line-strong"
              >
                <span
                  className={cn(
                    'block h-full origin-left bg-ink-muted transition-transform duration-(--duration-enter) ease-out-expo',
                    state === 'pending' ? 'scale-x-0' : 'scale-x-100',
                  )}
                />
              </span>
            )}
            <span
              className={cn(
                'relative z-10 grid size-6 place-items-center rounded-full transition-[background-color,box-shadow,transform] duration-(--duration-state) ease-out-expo',
                state === 'pending' && 'bg-surface-raised shadow-[0_0_0_1px_var(--line-control)]',
                state === 'running' && 'bg-surface-raised shadow-[0_0_0_1px_var(--line-strong)]',
                state === 'pass' && 'bg-success text-surface-raised',
                state === 'flagged' && 'scale-110 bg-danger text-surface-raised',
              )}
            >
              {state === 'running' && <OrbitLoader size={14} tone="accent" />}
              {state === 'pass' && <CheckIcon className="size-3.5 stroke-[2.5]" />}
              {state === 'flagged' && <FlagIcon className="size-3 stroke-[2.5]" />}
            </span>
            <span className="flex flex-col">
              <span
                className={cn(
                  'text-small font-medium',
                  done || state === 'running' ? 'text-ink' : 'text-ink-subtle',
                )}
              >
                {label}
              </span>
              <span className="figures text-label text-ink-subtle">
                {state === 'flagged' && flags
                  ? `${flags} flag${flags > 1 ? 's' : ''}`
                  : done && durations?.[stage] !== undefined
                    ? formatMs(durations[stage]!)
                    : state === 'running'
                      ? 'Running'
                      : 'Waiting'}
              </span>
            </span>
            <span className="sr-only">
              {state === 'pass'
                ? 'passed'
                : state === 'flagged'
                  ? 'flagged'
                  : state === 'running'
                    ? 'running'
                    : 'not started'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
