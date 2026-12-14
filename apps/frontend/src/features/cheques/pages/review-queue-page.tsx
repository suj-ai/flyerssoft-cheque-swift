import { ChevronRightIcon, InboxIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useSessionStore } from '@/lib/auth/session-store';
import { cn } from '@/lib/utils';
import type { QueueFilter } from '../apis/cheques.api';
import { useReviewQueue } from '../apis/cheques.queries';
import { Amount, ApprovalMeter, DemoDataBadge, ReasonBadge } from '../components/cheque-badges';
import { Segmented } from '../components/segmented';
import { SlaLeft } from '../components/sla';
import { useDemoClock } from '../hooks/use-demo-clock';
import type { Cheque, ReasonCategory } from '../types/cheque.types';
import {
  amountsAgree,
  approversNeeded,
  CATEGORY_LABEL,
  CHANNEL_LABEL,
  formatFils,
  routingAmount,
} from '../types/cheque.rules';

const FILTERS: { value: QueueFilter; label: string }[] = [
  { value: 'all', label: 'All open' },
  { value: 'mine', label: 'For me' },
  { value: 'second', label: 'Second approval' },
  { value: 'above_limit', label: 'Above limit' },
  { value: 'fraud', label: 'Possible tampering' },
];

const CATEGORIES = Object.keys(CATEGORY_LABEL) as ReasonCategory[];

export function ReviewQueuePage() {
  const [params, setParams] = useSearchParams();
  const user = useSessionStore((state) => state.user);
  const now = useDemoClock();
  const filter = (params.get('view') as QueueFilter | null) ?? 'all';
  const category = (params.get('category') as ReasonCategory | null) ?? 'all';
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 250);

  const queue = useReviewQueue({ filter, category, search: debounced, reviewerId: user?.id });

  const update = (key: string, value: string, fallback: string) => {
    const next = new URLSearchParams(params);
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Review queue"
        description="Cheques the pipeline could not send straight through, oldest deadline first. Every reason is listed; one is enough to hold a cheque."
        actions={<DemoDataBadge />}
      />

      <div className="flex flex-col gap-4">
        <Segmented
          label="Queue view"
          value={filter}
          onChange={(value) => update('view', value, 'all')}
          options={FILTERS.map((option) => ({
            ...option,
            count: queue.data?.counts[option.value],
          }))}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="queue-search">Search</Label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
              <Input
                id="queue-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cheque number or payee"
                className="pl-9"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:w-56">
            <Label htmlFor="queue-category">Reason</Label>
            <Select value={category} onValueChange={(value) => update('category', value, 'all')}>
              <SelectTrigger id="queue-category" className="w-full">
                <SelectValue placeholder="Any reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any reason</SelectItem>
                {CATEGORIES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {CATEGORY_LABEL[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {queue.isPending ? (
        <QueueTableSkeleton />
      ) : queue.isError ? (
        <EmptyState
          title="The queue could not be loaded"
          description={queue.error.message}
          icon={InboxIcon}
        />
      ) : queue.data.items.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title={search || category !== 'all' ? 'No cheques match' : 'Nothing waiting here'}
          description={
            search || category !== 'all'
              ? 'Try another cheque number or reason, or clear the filters.'
              : 'Every cheque in this view has been decided. New flags arrive here as the pipeline raises them.'
          }
          action={
            (search || category !== 'all') && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  update('category', 'all', 'all');
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <QueueTable items={queue.data.items} now={now} isFetching={queue.isPlaceholderData} />
      )}
    </div>
  );
}

const COLUMNS = ['Cheque', 'Held for', 'Amount', 'Approvals', 'Deadline'] as const;

function QueueTableHeader() {
  return (
    <TableHeader>
      <TableRow className="hover:bg-transparent">
        {COLUMNS.map((label) => (
          <TableHead key={label} className={cn(label === 'Amount' && 'text-right')}>
            {label}
          </TableHead>
        ))}
        <TableHead className="w-10" aria-label="Open" />
      </TableRow>
    </TableHeader>
  );
}

function QueueTable({
  items,
  now,
  isFetching,
}: {
  items: Cheque[];
  now: string;
  isFetching: boolean;
}) {
  const navigate = useNavigate();
  return (
    <div className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1">
      <Table
        className={cn('transition-opacity duration-(--duration-ui)', isFetching && 'opacity-60')}
      >
        <QueueTableHeader />
        <TableBody>
          {items.map((cheque) => {
            const agree = amountsAgree(cheque);
            const approvals = cheque.approvals.filter(
              (approval) => approval.decision === 'approve',
            ).length;
            return (
              <TableRow
                key={cheque.id}
                className="cursor-pointer"
                onClick={() => navigate(`/cheques/${cheque.id}`)}
              >
                <TableCell>
                  <Link
                    to={`/cheques/${cheque.id}`}
                    className="group flex flex-col rounded-xs"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <span className="flex items-baseline gap-2">
                      <span className="font-mono text-code text-ink-muted">
                        {cheque.chequeNumber}
                      </span>
                      <span className="max-w-56 truncate font-medium text-ink underline-offset-4 group-hover:underline">
                        {cheque.extraction.payee.value ?? 'Payee unread'}
                      </span>
                    </span>
                    <span className="text-small text-ink-subtle">
                      {CHANNEL_LABEL[cheque.channel]} · {cheque.drawnOn}
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <span className="flex max-w-80 flex-wrap gap-1">
                    {cheque.flags.map((flag) => (
                      <ReasonBadge key={flag.code} code={flag.code} />
                    ))}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className="flex flex-col items-end">
                    <Amount fils={routingAmount(cheque)} className="font-medium" />
                    {agree === false && (
                      <span className="figures text-small text-ink-subtle">
                        Figures {formatFils(cheque.extraction.figures.value!)} · words{' '}
                        {formatFils(cheque.extraction.words.value!)}
                      </span>
                    )}
                  </span>
                </TableCell>
                <TableCell>
                  <ApprovalMeter approved={approvals} needed={approversNeeded(cheque)} />
                </TableCell>
                <TableCell>
                  <SlaLeft dueAt={cheque.slaDueAt} now={now} />
                </TableCell>
                <TableCell className="pr-3 text-right">
                  <ChevronRightIcon aria-hidden className="ml-auto size-4 text-ink-subtle" />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p className="border-t px-4 py-2.5 text-small text-ink-subtle">
        Amounts show the larger of the figures and words readings, the one routing used.
      </p>
    </div>
  );
}

function QueueTableSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1"
      aria-busy="true"
    >
      <Table>
        <QueueTableHeader />
        <TableBody>
          {Array.from({ length: 8 }, (_, index) => (
            <TableRow key={index}>
              <TableCell>
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-4 w-52" />
                  <Skeleton className="h-3.5 w-40" />
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-32" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-4 w-28" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-24" />
              </TableCell>
              <TableCell />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
