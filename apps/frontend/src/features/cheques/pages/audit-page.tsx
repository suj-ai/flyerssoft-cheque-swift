import { LinkIcon, SearchIcon, ShieldAlertIcon, ShieldCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { cn } from '@/lib/utils';
import { useAudit, useVerifyChain } from '../apis/cheques.queries';
import { DemoDataBadge } from '../components/cheque-badges';
import { formatTimeSeconds, shortHash } from '../types/cheque.format';
import { EVENT_LABEL } from '../types/cheque.rules';

const integer = new Intl.NumberFormat('en-AE');

export function AuditPage() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get('cheque') ?? '');
  const debounced = useDebouncedValue(search, 250);
  const audit = useAudit({ search: debounced });
  const verify = useVerifyChain();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Audit trail"
        description="Every pipeline step and every human decision, hash-chained in order. Editing any row breaks the chain from that point on."
        actions={
          <>
            <DemoDataBadge />
            <Button onClick={() => verify.mutate()} loading={verify.isPending}>
              <ShieldCheckIcon />
              Verify chain
            </Button>
          </>
        }
      />

      <ChainStatus result={verify.data} />

      <div className="flex flex-col gap-2 sm:max-w-md">
        <Label htmlFor="audit-search">Search</Label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
          <Input
            id="audit-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cheque number, event or reviewer"
            className="pl-9"
          />
        </div>
      </div>

      {audit.data && audit.data.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title="No events match"
          description="Search by cheque number (e.g. 101233), an event such as approved, or a reviewer’s name."
          action={
            <Button variant="secondary" onClick={() => setSearch('')}>
              Clear search
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1">
          <Table
            className={cn(
              'transition-opacity duration-(--duration-ui)',
              audit.isPlaceholderData && 'opacity-60',
            )}
          >
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-20">Seq</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Cheque</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>By</TableHead>
                <TableHead>Detail</TableHead>
                <TableHead>Hash, links to</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!audit.data
                ? Array.from({ length: 10 }, (_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 7 }, (_, cell) => (
                        <TableCell key={cell}>
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : audit.data.slice(0, 80).map((event) => {
                    const person = event.actor !== 'system';
                    return (
                      <TableRow key={event.seq}>
                        <TableCell className="figures text-small text-ink-subtle">
                          {event.seq}
                        </TableCell>
                        <TableCell className="figures text-small text-ink-muted">
                          {formatTimeSeconds(event.at)}
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/cheques/${event.chequeId}`}
                            className="rounded-xs font-mono text-code text-ink underline-offset-4 hover:underline"
                          >
                            {event.chequeNumber}
                          </Link>
                        </TableCell>
                        <TableCell
                          className={cn(
                            'text-small',
                            person ? 'font-medium text-ink' : 'text-ink-muted',
                          )}
                        >
                          {EVENT_LABEL[event.type]}
                        </TableCell>
                        <TableCell
                          className={cn('text-small', person ? 'text-ink' : 'text-ink-subtle')}
                        >
                          {event.actor}
                        </TableCell>
                        <TableCell className="max-w-80 truncate text-small text-ink-muted">
                          {event.summary}
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-subtle">
                            <span className="text-ink-muted">{shortHash(event.hash, 8)}</span>
                            <LinkIcon aria-label="links to" className="size-3" />
                            {shortHash(event.prevHash, 8)}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
          {audit.data && audit.data.length > 80 && (
            <p className="border-t px-4 py-2.5 text-small text-ink-subtle">
              Showing the latest 80 of {integer.format(audit.data.length)} events today. Search to
              narrow down.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ChainStatus({
  result,
}: {
  result?: { ok: boolean; events: number; head: string; checkedAt: string };
}) {
  const ok = result?.ok ?? true;
  return (
    <section
      aria-live="polite"
      className="flex flex-col gap-4 rounded-md bg-surface-raised px-5 py-4 shadow-elevation-1 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-full',
            ok ? 'bg-accent-tint text-accent-text shadow-seal' : 'bg-danger/12 text-danger',
          )}
        >
          {ok ? <ShieldCheckIcon className="size-5" /> : <ShieldAlertIcon className="size-5" />}
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-body-lg font-semibold text-ink">
            {!result ? 'Chain intact at the last check' : ok ? 'Chain intact' : 'Chain broken'}
          </p>
          <p className="text-small text-ink-muted">
            {!result
              ? 'Checked automatically at 14:00 by system. Verify again any time.'
              : ok
                ? `Every one of ${integer.format(result.events)} events links to the one before it. Checked at ${formatTimeSeconds(result.checkedAt)}.`
                : 'An event no longer matches the hash the next event recorded. Escalate to operational risk.'}
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-small sm:text-right">
        <dt className="text-ink-subtle sm:col-span-2">Chain head</dt>
        <dd className="font-mono text-code text-ink sm:col-span-2">
          {result ? (
            shortHash(result.head, 12)
          ) : (
            <span className="font-sans text-ink-subtle">Verify to read</span>
          )}
        </dd>
        <dd className="col-span-2 text-ink-subtle">WORM: S3 Object Lock, head signed by KMS</dd>
      </dl>
    </section>
  );
}
