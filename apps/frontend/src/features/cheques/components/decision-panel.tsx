import { CircleCheckIcon, InfoIcon, UndoIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useSessionStore } from '@/lib/auth/session-store';
import { cn } from '@/lib/utils';
import { useDecide } from '../apis/cheques.queries';
import type { Cheque } from '../types/cheque.types';
import {
  approversNeeded,
  formatFils,
  routingAmount,
  SETTLEMENT_LABEL,
  STP_LIMIT_FILS,
} from '../types/cheque.rules';
import { formatTime } from '../types/cheque.format';
import { ApprovalMeter } from './cheque-badges';

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/**
 * Approve or return. One approver at or below AED 200,000.00; above it (or when the amount is
 * unknown) two different people: the panel says which rule applies and who has signed.
 * 'system' can never approve, and nobody signs twice.
 */
export function DecisionPanel({ cheque, onDecided }: { cheque: Cheque; onDecided?: () => void }) {
  const user = useSessionStore((state) => state.user);
  const decide = useDecide();
  const [comment, setComment] = useState('');
  const [confirmReturn, setConfirmReturn] = useState(false);

  const needed = approversNeeded(cheque);
  const approvals = cheque.approvals.filter((approval) => approval.decision === 'approve');
  const open = cheque.status === 'in_review' || cheque.status === 'awaiting_second';
  const alreadySigned = cheque.approvals.some((approval) => approval.reviewerId === user?.id);
  const amount = routingAmount(cheque);
  const finalApproval = approvals.length + 1 >= needed;

  const submit = (decision: 'approve' | 'return') => {
    if (!user) return;
    decide.mutate(
      {
        id: cheque.id,
        decision,
        comment: comment.trim(),
        reviewer: user.name,
        reviewerId: user.id,
      },
      {
        onSuccess: (updated) => {
          setComment('');
          setConfirmReturn(false);
          if (decision === 'return') toast.success(`Cheque ${updated.chequeNumber} returned`);
          else if (updated.status === 'released')
            toast.success(`Cheque ${updated.chequeNumber} released`, {
              description: updated.settlement
                ? `Queued for ${SETTLEMENT_LABEL[updated.settlement]}.`
                : undefined,
            });
          else
            toast.success('First approval signed', {
              description: 'A different approver must sign the second.',
            });
          onDecided?.();
        },
      },
    );
  };

  const rule =
    amount === null
      ? 'The amount could not be read, so two different approvers must approve.'
      : needed === 2
        ? `AED ${formatFils(amount)} is above AED ${formatFils(STP_LIMIT_FILS)}: two different approvers must approve.`
        : `At or below AED ${formatFils(STP_LIMIT_FILS)}: one approver releases it.`;

  return (
    <section
      aria-labelledby="decision"
      className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1"
    >
      <header className="flex items-center justify-between gap-3 border-b px-5 py-3">
        <h2 id="decision" className="text-h3 text-ink">
          Decision
        </h2>
        <ApprovalMeter approved={approvals.length} needed={needed} />
      </header>

      <div className="flex flex-col gap-4 px-5 py-4">
        <p className="flex gap-2.5 text-small text-ink-muted">
          <UsersIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-subtle" />
          {rule}
        </p>

        {cheque.approvals.length > 0 && (
          <ol className="flex flex-col gap-3" aria-label="Signatures so far">
            {cheque.approvals.map((approval) => (
              <li key={approval.reviewerId + approval.at} className="flex gap-3">
                <Avatar className="size-7">
                  <AvatarFallback className="text-[11px]">
                    {initials(approval.reviewer)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <p className="text-small text-ink">
                    <span className="font-medium">{approval.reviewer}</span>{' '}
                    <span
                      className={approval.decision === 'approve' ? 'text-success' : 'text-danger'}
                    >
                      {approval.decision === 'approve' ? 'approved' : 'returned'}
                    </span>{' '}
                    <span className="figures text-ink-subtle">at {formatTime(approval.at)}</span>
                  </p>
                  {approval.comment && (
                    <p className="text-small text-ink-muted">{approval.comment}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}

        {!open ? (
          <Outcome cheque={cheque} />
        ) : alreadySigned ? (
          <Alert variant="info">
            <InfoIcon />
            <AlertTitle>You signed the first approval</AlertTitle>
            <AlertDescription>
              Maker-checker: a different approver must sign the second. It is waiting in their
              queue.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="decision-note">
                Note for the audit trail{' '}
                <span className="font-normal text-ink-subtle">(needed to return)</span>
              </Label>
              <Textarea
                id="decision-note"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="e.g. Drawer confirmed by phone, callback ref CB-2291"
                className="min-h-20"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setConfirmReturn(true)}
                disabled={decide.isPending || comment.trim().length === 0}
              >
                <UndoIcon />
                Return cheque
              </Button>
              <Button
                onClick={() => submit('approve')}
                loading={decide.isPending && !confirmReturn}
              >
                <CircleCheckIcon />
                {finalApproval ? 'Approve and release' : 'Sign first approval'}
              </Button>
            </div>
          </>
        )}
      </div>

      <AlertDialog open={confirmReturn} onOpenChange={setConfirmReturn}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Return cheque {cheque.chequeNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              It goes back to{' '}
              {cheque.direction === 'inward' ? 'the presenting bank' : 'the depositor'} with your
              note and every reason code. This cannot be undone from Cheque Swift.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p className="rounded-sm bg-surface-sunken px-3 py-2 text-small text-ink">{comment}</p>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep in review</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                event.preventDefault();
                submit('return');
              }}
            >
              Return cheque
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function Outcome({ cheque }: { cheque: Cheque }) {
  if (cheque.status === 'returned')
    return (
      <Alert variant="destructive">
        <UndoIcon />
        <AlertTitle>Returned</AlertTitle>
        <AlertDescription>
          Sent back to {cheque.direction === 'inward' ? 'the presenting bank' : 'the depositor'}{' '}
          with its reason codes.
        </AlertDescription>
      </Alert>
    );
  return (
    <Alert variant="success">
      <CircleCheckIcon />
      <AlertTitle className={cn(cheque.route === 'stp' && 'text-ink')}>
        {cheque.route === 'stp' ? 'Released straight through' : 'Approved and released'}
      </AlertTitle>
      <AlertDescription>
        {cheque.settlement
          ? `${cheque.status === 'settled' ? 'Settled' : 'Queued'} for ${SETTLEMENT_LABEL[cheque.settlement]}.`
          : 'Waiting for On-Us classification before settlement.'}
      </AlertDescription>
    </Alert>
  );
}
