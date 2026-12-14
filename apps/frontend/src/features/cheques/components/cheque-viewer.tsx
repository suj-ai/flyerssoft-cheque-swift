import { EyeIcon, EyeOffIcon, MinusIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { Cheque, ChequeRegion } from '../types/cheque.types';
import { shortHash } from '../types/cheque.format';
import { ChequeImage } from './cheque-image';
import { Segmented } from './segmented';

const ZOOMS = [
  { level: 100, className: 'w-full' },
  { level: 150, className: 'w-[150%]' },
  { level: 200, className: 'w-[200%]' },
] as const;

interface ChequeViewerProps {
  cheque: Cheque;
  side: 'front' | 'back';
  onSideChange: (side: 'front' | 'back') => void;
  highlight?: ChequeRegion | null;
}

/** Front and back of the scan with flag outlines, a flags toggle and three zoom steps. */
export function ChequeViewer({ cheque, side, onSideChange, highlight }: ChequeViewerProps) {
  const [zoom, setZoom] = useState(0);
  const [showFlags, setShowFlags] = useState(true);
  const backFlags = cheque.flags.filter((flag) => flag.side === 'back').length;
  const frontFlags = cheque.flags.filter(
    (flag) => flag.region && (flag.side ?? 'front') === 'front',
  ).length;

  return (
    <section
      aria-label="Cheque images"
      className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
        <Segmented
          label="Image side"
          value={side}
          onChange={onSideChange}
          options={[
            { value: 'front', label: 'Front', count: frontFlags || undefined },
            { value: 'back', label: 'Back', count: backFlags || undefined },
          ]}
        />
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={showFlags}
            onClick={() => setShowFlags((value) => !value)}
          >
            {showFlags ? <EyeIcon /> : <EyeOffIcon />}
            {showFlags ? 'Flags shown' : 'Flags hidden'}
          </Button>
          <span aria-hidden className="mx-1 h-5 w-px bg-line-hairline" />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Zoom out"
                disabled={zoom === 0}
                onClick={() => setZoom((value) => Math.max(0, value - 1))}
              >
                <MinusIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Zoom out</TooltipContent>
          </Tooltip>
          <span className="figures w-11 text-center text-small text-ink-muted" aria-live="polite">
            {ZOOMS[zoom]!.level}%
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Zoom in"
                disabled={zoom === ZOOMS.length - 1}
                onClick={() => setZoom((value) => Math.min(ZOOMS.length - 1, value + 1))}
              >
                <PlusIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Zoom in</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="overflow-auto bg-surface-sunken p-3 sm:p-4">
        <ChequeImage
          cheque={cheque}
          side={side}
          showFlags={showFlags}
          highlight={highlight}
          className={cn('max-w-none rounded-[6px] shadow-elevation-1', ZOOMS[zoom]!.className)}
        />
      </div>

      <p className="flex flex-wrap gap-x-5 gap-y-1 border-t px-4 py-2.5 text-small text-ink-subtle">
        <span>
          SHA-256 front{' '}
          <span className="font-mono text-code text-ink-muted">
            {shortHash(cheque.imageHashes.front, 10)}
          </span>
        </span>
        <span>
          back{' '}
          <span className="font-mono text-code text-ink-muted">
            {shortHash(cheque.imageHashes.back, 10)}
          </span>
        </span>
        <span className="sm:ml-auto">Stored in AWS me-central-1 (UAE)</span>
      </p>
    </section>
  );
}
