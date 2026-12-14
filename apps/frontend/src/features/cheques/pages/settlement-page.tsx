import { BadgeCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/page-header';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { useBatches, useReleased } from '../apis/cheques.queries';
import { Amount, ChequeStatusBadge, DemoDataBadge } from '../components/cheque-badges';
import { ProportionBar } from '../components/charts';
import { Panel } from '../components/cheque-evidence';
import { Segmented } from '../components/segmented';
import type { BatchStatus, SettlementBatch, SettlementPath } from '../types/cheque.types';
import {
  formatFils,
  formatFilsCompact,
  routingAmount,
  SETTLEMENT_LABEL,
} from '../types/cheque.rules';
import { formatTime } from '../types/cheque.format';

const integer = new Intl.NumberFormat('en-AE');

const PATHS: { path: SettlementPath; how: string; fill: string; swatch: string }[] = [
  {
    path: 'off_us_iccs',
    how: 'Presented to other banks through CBUAE ICCS',
    fill: 'fill-ink',
    swatch: 'bg-ink',
  },
  {
    path: 'on_us_internal',
    how: 'Drawn on us: an internal book transfer',
    fill: 'fill-ink-muted',
    swatch: 'bg-ink-muted',
  },
  {
    path: 'inward_debit',
    how: 'Inward from ICCS: debit the drawer',
    fill: 'fill-line-control',
    swatch: 'bg-line-control',
  },
];

const BATCH_STATUS: Record<
  BatchStatus,
  { label: string; variant: 'outline' | 'secondary' | 'success'; dot: string }
> = {
  building: { label: 'Building', variant: 'outline', dot: 'rounded-full ring-1 ring-current' },
  presented: {
    label: 'Presented',
    variant: 'secondary',
    dot: 'rounded-full bg-linear-to-r from-current from-50% to-transparent to-50% ring-1 ring-current',
  },
  acknowledged: {
    label: 'Acknowledged',
    variant: 'success',
    dot: 'rounded-full bg-linear-to-r from-current from-50% to-transparent to-50% ring-1 ring-current',
  },
  settled: { label: 'Settled', variant: 'success', dot: 'rounded-full bg-current' },
};

export function SettlementPage() {
  const batches = useBatches();
  const released = useReleased();
  const [path, setPath] = useState<SettlementPath | 'all'>('all');

  const totals = PATHS.map(({ path: key }) => {
    const list = batches.data?.filter((batch) => batch.path === key) ?? [];
    return {
      path: key,
      items: list.reduce((sum, batch) => sum + batch.items, 0),
      value: list.reduce((sum, batch) => sum + batch.valueFils, 0),
    };
  });

  const items = released.data?.filter((cheque) => path === 'all' || cheque.settlement === path);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settlement"
        description="Released cheques leave by one of three paths. Off-Us items must be in a presentment batch before 17:00 to clear today."
        actions={<DemoDataBadge />}
      />

      <section
        aria-label="Value by path"
        className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1"
      >
        <div className="grid sm:grid-cols-3">
          {PATHS.map(({ path: key, how, swatch }, index) => {
            const total = totals[index]!;
            return (
              <div
                key={key}
                className="flex flex-col gap-1 border-line-hairline px-5 py-4 not-last:border-b sm:not-last:border-r sm:not-last:border-b-0"
              >
                <p className="flex items-center gap-2 text-small text-ink-muted">
                  <span aria-hidden className={cn('size-2 rounded-[2px]', swatch)} />
                  {SETTLEMENT_LABEL[key]}
                </p>
                {batches.data ? (
                  <p className="figures text-metric text-ink">
                    <span className="mr-1.5 text-body font-medium text-ink-subtle">AED</span>
                    {formatFilsCompact(total.value)}
                  </p>
                ) : (
                  <Skeleton className="my-0.5 h-7 w-28" />
                )}
                <p className="text-small text-ink-subtle">
                  {batches.data ? `${integer.format(total.items)} cheques · ` : ''}
                  {how}
                </p>
              </div>
            );
          })}
        </div>
        <div className="border-t px-5 py-3.5">
          {batches.data ? (
            <ProportionBar
              segments={PATHS.map(({ path: key, fill }, index) => ({
                key,
                value: totals[index]!.value,
                className: fill,
                label: SETTLEMENT_LABEL[key],
              }))}
            />
          ) : (
            <Skeleton className="h-2.5 w-full" />
          )}
        </div>
      </section>

      <Panel title="Batches today">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Batch</TableHead>
              <TableHead>Path</TableHead>
              <TableHead>Window</TableHead>
              <TableHead className="text-right">Cheques</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead>Cut-off</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!batches.data
              ? Array.from({ length: 5 }, (_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 7 }, (_, cell) => (
                      <TableCell key={cell}>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : batches.data.map((batch) => <BatchRow key={batch.id} batch={batch} />)}
          </TableBody>
        </Table>
      </Panel>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h3 text-ink">Released cheques</h2>
          <Segmented
            label="Settlement path"
            value={path}
            onChange={setPath}
            options={[
              { value: 'all', label: 'All', count: released.data?.length },
              ...PATHS.map(({ path: key }) => ({
                value: key,
                label: SETTLEMENT_LABEL[key],
                count: released.data?.filter((cheque) => cheque.settlement === key).length,
              })),
            ]}
          />
        </div>
        <div className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Cheque</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Path</TableHead>
                <TableHead>Released by</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!items
                ? Array.from({ length: 6 }, (_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 5 }, (_, cell) => (
                        <TableCell key={cell}>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : items.map((cheque) => {
                    const approvers = cheque.approvals.filter(
                      (approval) => approval.decision === 'approve',
                    );
                    return (
                      <TableRow key={cheque.id}>
                        <TableCell>
                          <Link
                            to={`/cheques/${cheque.id}`}
                            className="group flex items-baseline gap-2 rounded-xs"
                          >
                            <span className="figures w-11 text-small text-ink-subtle">
                              {formatTime(cheque.capturedAt)}
                            </span>
                            <span className="font-mono text-code text-ink-muted">
                              {cheque.chequeNumber}
                            </span>
                            <span className="font-medium text-ink underline-offset-4 group-hover:underline">
                              {cheque.extraction.payee.value}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="text-right">
                          <Amount fils={routingAmount(cheque)} />
                        </TableCell>
                        <TableCell className="text-ink-muted">
                          {cheque.settlement ? SETTLEMENT_LABEL[cheque.settlement] : '–'}
                        </TableCell>
                        <TableCell>
                          {approvers.length ? (
                            <span className="text-small text-ink">
                              {approvers.map((approval) => approval.reviewer).join(' and ')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-small text-accent-text">
                              <BadgeCheckIcon className="size-4" />
                              Straight through
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <ChequeStatusBadge status={cheque.status} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

function BatchRow({ batch }: { batch: SettlementBatch }) {
  const status = BATCH_STATUS[batch.status];
  return (
    <TableRow>
      <TableCell className="font-mono text-code text-ink">{batch.id}</TableCell>
      <TableCell className="text-ink-muted">{SETTLEMENT_LABEL[batch.path]}</TableCell>
      <TableCell className="text-ink-muted">{batch.window}</TableCell>
      <TableCell className="figures text-right text-ink">{integer.format(batch.items)}</TableCell>
      <TableCell className="text-right">
        <span className="figures text-ink">
          <span className="mr-1 text-[0.78em] text-ink-subtle">AED</span>
          {formatFils(batch.valueFils)}
        </span>
      </TableCell>
      <TableCell className="figures text-ink-muted">{formatTime(batch.cutoffAt)}</TableCell>
      <TableCell>
        <Badge variant={status.variant}>
          <span aria-hidden className={cn('size-1.5', status.dot)} />
          {status.label}
        </Badge>
      </TableCell>
    </TableRow>
  );
}
