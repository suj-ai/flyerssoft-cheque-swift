import { BadgeCheckIcon, FlaskConicalIcon, UserCheckIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { ChequeStatus, Fils, ReasonCode, Route } from '../types/cheque.types';
import { formatFils, REASONS, STATUS_LABEL } from '../types/cheque.rules';

/** An AED amount: tabular, widened figures, always two decimals, currency set quieter. */
export function Amount({
  fils,
  className,
  currencyClassName,
}: {
  fils: Fils | null;
  className?: string;
  currencyClassName?: string;
}) {
  if (fils === null) return <span className={cn('text-ink-subtle', className)}>Unreadable</span>;
  return (
    <span className={cn('figures whitespace-nowrap text-ink', className)}>
      <span className={cn('mr-1 text-[0.78em] font-medium text-ink-subtle', currencyClassName)}>
        AED
      </span>
      {formatFils(fils)}
    </span>
  );
}

/** Reason code chip. Possible tampering is the only category tinted danger; the rest stay neutral. */
export function ReasonBadge({ code, className }: { code: ReasonCode; className?: string }) {
  const meta = REASONS[code];
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant={meta.category === 'tamper' ? 'destructive' : 'outline'}
          className={className}
        >
          {meta.category === 'tamper' && (
            <span aria-hidden className="size-1.5 rounded-[1px] bg-current" />
          )}
          {meta.label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        <span className="font-mono">{code}</span>
      </TooltipContent>
    </Tooltip>
  );
}

const STATUS_VARIANT = {
  processing: 'secondary',
  in_review: 'warning',
  awaiting_second: 'warning',
  released: 'success',
  returned: 'destructive',
  settled: 'success',
} as const satisfies Record<ChequeStatus, 'secondary' | 'warning' | 'success' | 'destructive'>;

/** State by shape as well as colour: ring = waiting, half = partly done, solid = done, square = stopped. */
const STATUS_DOT = {
  processing: 'size-1.5 rounded-full ring-1 ring-current',
  in_review: 'size-1.5 rounded-full ring-1 ring-current',
  awaiting_second:
    'size-1.5 rounded-full bg-linear-to-r from-current from-50% to-transparent to-50% ring-1 ring-current',
  released: 'size-1.5 rounded-full bg-current',
  returned: 'size-1.5 rounded-[1px] bg-current',
  settled: 'size-1.5 rounded-full bg-current',
} as const satisfies Record<ChequeStatus, string>;

export function ChequeStatusBadge({ status }: { status: ChequeStatus }) {
  return (
    <Badge variant={STATUS_VARIANT[status]}>
      <span aria-hidden className={STATUS_DOT[status]} />
      {STATUS_LABEL[status]}
    </Badge>
  );
}

/** Straight-through items carry the brand's verified seal; review items stay plain. */
export function RouteBadge({ route }: { route: Route }) {
  return route === 'stp' ? (
    <Badge className="bg-accent-tint text-accent-text shadow-seal ring-0">
      <BadgeCheckIcon />
      Straight through
    </Badge>
  ) : (
    <Badge variant="outline">
      <UserCheckIcon />
      Human review
    </Badge>
  );
}

/** "1 of 2" approvals, drawn as filled and open marks so the count reads without colour. */
export function ApprovalMeter({ approved, needed }: { approved: number; needed: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap"
      aria-label={`${approved} of ${needed} approvals`}
    >
      <span aria-hidden className="flex gap-1">
        {Array.from({ length: needed }, (_, index) => (
          <span
            key={index}
            className={cn(
              'size-2 rounded-full',
              index < approved ? 'bg-success' : 'ring-1 ring-line-control ring-inset',
            )}
          />
        ))}
      </span>
      <span className="figures text-small text-ink-muted">
        {approved} of {needed}
      </span>
    </span>
  );
}

/** Every cheque screen says plainly that its data is synthetic. */
export function DemoDataBadge() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="secondary" tabIndex={0}>
          <FlaskConicalIcon />
          Demo data
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">
        Synthetic cheques and a mocked extraction model. No real customers, accounts or banks.
      </TooltipContent>
    </Tooltip>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs bg-surface-raised px-1 font-mono text-[11px] text-ink-muted shadow-control">
      {children}
    </kbd>
  );
}
