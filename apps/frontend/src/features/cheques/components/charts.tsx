import { useId } from 'react';
import { cn } from '@/lib/utils';
import { formatTime } from '../types/cheque.format';

/*
 * Proportional marks, drawn in SVG without a viewBox: x and width take percentages, text keeps its
 * real pixel size at every width, and no inline style is needed.
 */

const pct = (value: number) => `${Math.max(0, Math.min(100, value * 100))}%`;

export interface Segment {
  key: string;
  value: number;
  /** A fill utility from the tokens, e.g. `fill-action`. */
  className: string;
  label: string;
}

/** One bar split by share: STP vs review, value by settlement path. */
export function ProportionBar({
  segments,
  className,
}: {
  segments: Segment[];
  className?: string;
}) {
  const clip = useId();
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  const starts = segments.map((_, index) =>
    segments.slice(0, index).reduce((sum, segment) => sum + segment.value, 0),
  );

  return (
    <svg
      role="img"
      aria-label={segments
        .map((s) => `${s.label} ${Math.round((s.value / total) * 100)}%`)
        .join(', ')}
      className={cn('block h-2.5 w-full', className)}
    >
      <defs>
        <clipPath id={clip}>
          <rect width="100%" height="100%" rx="3" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="100%" height="100%" className="fill-surface-sunken" />
        {segments.map((segment, index) => {
          const x = (starts[index] ?? 0) / total;
          return (
            <rect
              key={segment.key}
              x={pct(x)}
              width={pct(segment.value / total)}
              height="100%"
              strokeWidth="2"
              className={cn('stroke-surface-raised', segment.className)}
            />
          );
        })}
      </g>
    </svg>
  );
}

/** A single share bar for a table row (reason counts, SLA left). */
export function Meter({
  value,
  className,
  trackClassName = 'fill-surface-sunken',
  label,
}: {
  value: number;
  className: string;
  trackClassName?: string;
  label: string;
}) {
  const clip = useId();
  return (
    <svg role="img" aria-label={label} className="block h-1.5 w-full">
      <defs>
        <clipPath id={clip}>
          <rect width="100%" height="100%" rx="2" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="100%" height="100%" className={trackClassName} />
        <rect width={pct(value)} height="100%" className={className} />
      </g>
    </svg>
  );
}

const DAY_START = 7;
const DAY_END = 18;

const position = (iso: string) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
    timeZone: 'Asia/Dubai',
  }).formatToParts(new Date(iso));
  const hour = Number(parts.find((part) => part.type === 'hour')?.value);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value);
  return (hour + minute / 60 - DAY_START) / (DAY_END - DAY_START);
};

/**
 * The ICCS clearing day as a length: deposits by 10:00 clear the same day, presentment closes at
 * 17:00. Elapsed time is filled; what is left before the close is the open track. `compact` labels
 * only now, the cut-off and the close, for narrow rails.
 */
export function IccsWindow({
  now,
  depositCutoff,
  presentmentClose,
  compact = false,
}: {
  now: string;
  depositCutoff: string;
  presentmentClose: string;
  compact?: boolean;
}) {
  const hatch = useId();
  const nowX = position(now);
  const cutoffX = position(depositCutoff);
  const closeX = position(presentmentClose);
  const hours = Array.from({ length: DAY_END - DAY_START + 1 }, (_, index) => DAY_START + index);
  /** Compact keeps a slimmer caption row, for the now label only. */
  const y = (value: number) => String(compact ? value - 4 : value);
  const nowAnchor = nowX > 0.88 ? 'end' : nowX < 0.12 ? 'start' : 'middle';

  return (
    <svg
      role="img"
      aria-label={`Clearing day. Now ${formatTime(now)}. Same-day deposit cut-off ${formatTime(depositCutoff)}. ICCS presentment closes ${formatTime(presentmentClose)}.`}
      className={cn('block w-full overflow-visible', compact ? 'h-[60px]' : 'h-[68px]')}
    >
      <defs>
        <pattern
          id={hatch}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="6" strokeWidth="2" className="stroke-line-strong" />
        </pattern>
      </defs>

      {/* Hour ticks */}
      {hours.map((hour) => {
        const x = pct((hour - DAY_START) / (DAY_END - DAY_START));
        const edge = hour === DAY_START ? 'start' : hour === DAY_END ? 'end' : 'middle';
        return (
          <g key={hour}>
            <line
              x1={x}
              x2={x}
              y1={y(40)}
              y2={y(44)}
              strokeWidth="1"
              className="stroke-line-strong"
            />
            {!compact && hour % 2 === 1 && (
              <text
                x={x}
                y={y(60)}
                fontSize="11"
                textAnchor={edge}
                className="figures fill-ink-subtle"
              >
                {String(hour).padStart(2, '0')}:00
              </text>
            )}
          </g>
        );
      })}

      {compact && (
        <>
          <text
            x={pct(nowX)}
            y={y(12)}
            fontSize="11"
            fontWeight="600"
            textAnchor={nowAnchor}
            className="figures fill-ink"
          >
            Now {formatTime(now)}
          </text>
          <text
            x={pct(cutoffX)}
            y={y(60)}
            fontSize="11"
            textAnchor="middle"
            className="figures fill-ink-subtle"
          >
            {formatTime(depositCutoff)} cut-off
          </text>
          <text
            x={pct(closeX)}
            y={y(60)}
            fontSize="11"
            textAnchor="middle"
            className="figures fill-ink-muted"
          >
            {formatTime(presentmentClose)} close
          </text>
        </>
      )}

      {/* Track: elapsed, open, after close */}
      <rect y={y(24)} width="100%" height="12" rx="3" className="fill-surface-sunken" />
      <rect y={y(24)} width={pct(nowX)} height="12" rx="3" className="fill-line-strong" />
      <rect x={pct(closeX)} y={y(24)} width={pct(1 - closeX)} height="12" fill={`url(#${hatch})`} />

      {/* Same-day deposit cut-off */}
      <line
        x1={pct(cutoffX)}
        x2={pct(cutoffX)}
        y1={y(18)}
        y2={y(40)}
        strokeWidth="1.5"
        className="stroke-ink-subtle"
      />
      {!compact && (
        <text x={pct(cutoffX)} y="12" fontSize="11" textAnchor="middle" className="fill-ink-muted">
          Same-day cut-off
        </text>
      )}

      {/* Presentment close */}
      <line
        x1={pct(closeX)}
        x2={pct(closeX)}
        y1={y(18)}
        y2={y(40)}
        strokeWidth="1.5"
        strokeDasharray="3 2"
        className="stroke-ink-muted"
      />
      {!compact && (
        <text
          x={pct(closeX)}
          y="12"
          fontSize="11"
          fontWeight="600"
          textAnchor="middle"
          className="fill-ink"
        >
          Presentment closes
        </text>
      )}

      {/* Now */}
      <line
        x1={pct(nowX)}
        x2={pct(nowX)}
        y1={y(20)}
        y2={y(40)}
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-ink"
      />
      <circle cx={pct(nowX)} cy={y(20)} r="3.5" className="fill-ink" />
    </svg>
  );
}
